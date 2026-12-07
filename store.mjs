// Transaction callbacks MUST be synchronous, deterministic and perform no network I/O.
export const initial = () => ({enabled:false,peers:{},seen:{},daily:{},monthly:{}});
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
export function validateState(s) {if(!object(s)||typeof s.enabled!=='boolean'||!['peers','seen','daily','monthly'].every(k=>Object.hasOwn(s,k)&&object(s[k]))) throw Error('Invalid state'); return s;}
// Only a separately provisioned sandbox pool may be injected. No connection-string fallback.
export class PostgresStore {
  constructor(pool){if(typeof pool?.connect!=='function')throw Error('Sandbox pool required');this.pool=pool;}
  async tx(fn){
    if(typeof fn!=='function'||fn.constructor.name==='AsyncFunction')throw Error('Synchronous callback required');
    const c=await this.pool.connect();let begun=false,discard=false;
    try{
      await c.query('BEGIN');begun=true;
      await c.query("SET LOCAL lock_timeout = '3s'");
      await c.query("SET LOCAL statement_timeout = '5s'");
      await c.query("SET LOCAL idle_in_transaction_session_timeout = '10s'");
      const r=await c.query('SELECT state FROM gvs_wa_sandbox.state WHERE id = 1 FOR UPDATE');
      if(r.rowCount!==1)throw Error('Sandbox not initialized');
      const s=validateState(r.rows[0].state);const result=fn(s);
      if(result?.then)throw Error('Async transaction callback');
      validateState(s);
      const updated=await c.query('UPDATE gvs_wa_sandbox.state SET state=$1::jsonb WHERE id=1',[JSON.stringify(s)]);
      if(updated.rowCount!==1)throw Error('Sandbox state update refused');
      // Do not retry a failed COMMIT; its outcome could be unknown.
      try{await c.query('COMMIT');begun=false;}catch(e){discard=true;throw e;}
      return result;
    }catch(e){if(begun){try{await c.query('ROLLBACK')}catch{discard=true;}}else{discard=true;}throw e;}
    finally{c.release(discard);}
  }
}
