import test from "node:test";
import assert from "node:assert/strict";
import {saigonStart} from "../api/saigon-handoff.mjs";
for(const locale of ["en","ru","vi","it","ja","ko","zh-hans","zh-hant"]){
  test(locale+" direct, reference, ambiguous receipt",()=>{
    const base=locale.replace("-","_")+"_saigon",ref="GVS-WEB-20261205-ABCDE";
    const direct=saigonStart(base),receipt=saigonStart(base+"_"+ref),ambiguous=saigonStart(base+"_unconfirmed");
    for(const r of [direct,receipt,ambiguous]){
      assert.equal(r.locale,locale);
      assert.equal(r.lang,["en","ru","vi"].includes(locale)?locale:"en");
      assert.ok(r.text.endsWith("https://saigon.govietstay.com/"+locale));
    }
    assert.ok(receipt.text.includes(ref));
    assert.ok(!direct.text.includes(ref));
    assert.notEqual(direct.text,ambiguous.text);
    assert.notEqual(receipt.text,ambiguous.text);
  });
}
test("reject malformed or unrelated sources",()=>{
 for(const s of ["en_saigon_1234","en_saigon_GVS-WEB-20261205-ABCDE_extra","en_saigon_@someone","en_saigon_+84912345678","xx_saigon","ru_bana_widget",""])assert.equal(saigonStart(s),null);
});
