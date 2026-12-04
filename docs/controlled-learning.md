# Controlled learning / GoVietStay

12 bilingual consultation topics, 24 synthetic examples based on service needs, not customer transcripts. No LLM model training or autonomous editing.

## Human review
1. Collect repeated unanswered questions and poor responses in a private authorized workspace, with appropriate privacy notice. Do not export raw chats, contact details or payment information to this public repository.
2. De-identify and paraphrase the question; record expected RU/EN answer, official source, verification date, owner, expiry and approval status. Customer statements are not automatically facts.
3. Verify prices, availability and safety; require owner approval. Add only sanitized approved patterns and expected answers to training.js; add positive and negative tests.
4. Preview, review regressions and release. Update or revoke outdated answers.

## Learning signals
learningSignal returns an allowlisted category, language and reason, without customer ID, message text, hotel, date, phone or payment information. It does not transmit or persist signals. A private durable review queue and conversation memory require configuration and privacy review. The current RAM context is not durable. Never enable raw logging.

Run node --test tests/training.test.mjs.
