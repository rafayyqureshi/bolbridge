# BolBridge

A rule-based splitter handles common English and Roman Urdu conjunctions. A text classifier ranks six destinations. Editable assignments take priority. Identifier patterns are incomplete. Always review the masked text before sending it anywhere.

## Lab companion

Open [Trainer](web/lab.html) for the separate Threadline workspace. The following notes refer to that companion.

# Threadline

Threadline is an interactive support inbox for a fictional online store. It trains a small six-way text classifier directly in the browser. A reviewer can inspect evidence, change a suggested route and see how that decision affects similar requests. Everything runs locally in a single tab. There is no helpdesk integration and no messages are sent to customers.

## Try a review

1. Open `web/index.html` in a current browser, or serve the contents of `web/` from a static host. On a phone, tap a ticket to see its details.
2. Select Hira Malik’s message. The model sees Roman Urdu mixed with English and suggests Payments. Open **Why this?** to compare the nearest training example and the largest contributions to that route.
3. Create a ticket containing `Shoes ka size chota hai. Doosra size mil jaye ga?` and note its score for Returns.
4. Find Maya Shah’s sample. Its initial suggestion is Order changes, with competing evidence for Returns. Choose **Returns**, then **Correct & train**. Reopen your new ticket. In a clean session its Returns score moves from approximately 42% to 91%. The reviewed ticket retains its pre-review prediction. **Undo** removes that example and rebuilds the model.
5. Use **Model report** to inspect the fixed evaluation. Select an amber cell to read all examples behind one particular mistake. Reviews never change these benchmark numbers.

## Inputs, output and reset

- A new ticket accepts an optional subject and a message up to 800 characters. Only the message enters the model. Use English or Roman Urdu written in Latin letters. The supplied language tags describe the fictional examples, and the classifier does not attempt language identification.
- **Batch import** accepts pasted text or a UTF-8 plain-text file up to 250,000 bytes, with one ticket per nonempty line. Each line must contain at least two adjacent Latin letters. Any invalid message rejects the batch. A session holds 100 tickets including 12 samples.
- Search covers ticket ID, customer, text, sample language and current route. The filter uses the saved label when available. Low confidence means an unreviewed prediction below 60% or a message without any recognized features.
- **Export CSV** downloads all tickets, including the text, original or latest unreviewed suggestion, confidence, saved decision, closest example, evidence and six route scores. Numeric scores are fractions. Spreadsheet formula-like fields are quoted and prefixed with an apostrophe. Export before resetting. The export contains the text you entered, so use fictional examples only.
- The reset control in the header restores the original inbox. Reloading also clears reviews and user-entered tickets. No browser storage, network inference or build step is required.

## Model design

The examples in `web/corpus.js` were written for this project. Payments covers checkout, billing and vouchers. Delivery covers tracking and delays. Returns covers exchanges, refunds and damaged items. Order changes covers edits before fulfillment. Account covers sign-in and profile problems. Product help covers availability, specifications and compatibility.

1. **Tokenization.** Extract lowercased ASCII letter sequences, drop single letters and deduplicate terms. Filter common English and Roman Urdu function words, retaining the original terms if filtering would remove all of them.
2. **Features.** Each term emits its complete word with weight 0.7 and its unique boundary-padded character groups of length three through five. Each of the term’s `k` character features gets weight `1 / sqrt(k)`. Short overlapping character groups allow partial matches across spellings such as `parcel` and `parcell`.
3. **Weighting.** Sum the features over unique words. Multiply each feature by `sqrt(1 + ln((N + 1) / (df + 1)))`, where N counts training messages and df counts training messages containing that feature. Use df zero for unknown features. Normalize each message to unit Euclidean length. Unknown features use part of this length but contribute no overlap.
4. **Retrieval.** For each route, normalize the sum of its training vectors to obtain a class center. Compute the cosine similarity to that center and find the highest cosine similarity to an individual example of the same route. The raw score is 0.56 times the nearest similarity plus 0.44 times the center similarity. The former favors a close paraphrase while the latter rewards broader evidence.
5. **Ranking.** Apply softmax to ten times the raw scores. These percentages compare six alternatives and are uncalibrated. If all overlaps are zero, suppress the scores and show Unclear. Any other tie follows the documented route order.
6. **Explanation.** Hold the selected neighbor and center fixed. Compute each token’s share of their weighted dot product using the same query normalization. Contributions add back to the raw route score. This is a decomposition of one score, so deleting a word and choosing a new neighbor can have a different effect. The highlighted terms show up to four contributions individually worth at least 6%. The details view shows up to eight.
7. **Feedback.** A saved label adds one example or overrides the same normalized message. Matching ignores capitalization, numbers and punctuation. Matching tickets share a decision. The model recomputes document frequencies, sparse vectors and centers, then scores the remaining unreviewed tickets. Undo reverts the matching feedback. Reviewed predictions are frozen to avoid showing an artificial gain from predicting a message on its own label.

The search scans the training vectors once per request. Its cost grows linearly with the example count for a fixed feature size. A production system could index sparse features and evaluate approximate retrieval, measuring how many true neighbors are lost.

## Validation and results

Run `node --test tests/*.test.cjs` from the project root using Node.js 20 or newer. No package installation is needed. The tests check the split, full confusion matrix, feature counts, bilingual spelling variants, score and explanation arithmetic, uncertain inputs, label changes, duplicate handling, batch validation and CSV output.

The fixed baseline uses 192 training messages with 16 English and 16 Roman Urdu messages per route. It learns 3,951 features. The held-out set has 72 separate messages with six examples per language per route. Neither fitting nor weighting reads the held-out messages. All test messages, including uncertain ones, count in the evaluation.

| Measure | Result |
| --- | ---: |
| Top prediction correct | 56 of 72 |
| Accuracy | 77.8% |
| Macro F1 | 0.783 |
| English correct | 28 of 36 |
| Roman Urdu correct | 28 of 36 |

Macro F1 averages `2TP / (2TP + FP + FN)` across the six routes. The hardest category was Returns with 7 of 12 classified correctly. Three of these 12 appeared to be Order changes. For example, describing the wrong color after delivery shares vocabulary with a request to change a color before dispatch.

The same author wrote both splits and the categories are balanced by design. This is a small, illustrative benchmark. It cannot establish performance on real customer traffic, differences across language communities or the effectiveness of review feedback on future tickets. The browser report always evaluates the original model, even if someone enters a held-out example in the live inbox.

## Interview discussion

- **Why use subwords?** They offer spelling tolerance and transparent evidence at low computational cost. Unrelated words can share the same fragments, and a bag of terms discards order and negation.
- **Where is human review most valuable?** Review uncertain predictions and cases where multiple routes require different actions. An unrelated message can still receive a confident answer because the model compares a closed set of routes. The 60% cutoff is a demonstration choice. A deployment would need a separate calibration sample and an explicit cost for incorrect assignments.
- **How would you validate a production version?** Obtain appropriately licensed, de-identified, independently labeled examples. Separate customers and near-duplicate templates across splits, reserve a later time window for final evaluation and report route-level precision, recall, abstention rates and calibration by language. Preserve a rollback path for incorrect reviews.
- **What is outside the scope?** The app does not interpret Urdu script, reason over conversation history, handle multiple labels simultaneously or estimate customer urgency. The small corpus has limited vocabulary and does not represent real customer distributions.

## References and credits

The classifier, ticket corpus and examples are original. Mathematical references include [Stanford’s vector-space classification chapter](https://nlp.stanford.edu/IR-book/pdf/14vcat.pdf), [scikit-learn’s word-boundary n-gram documentation](https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html) and [macro F1 documentation](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html). The runtime uses plain JavaScript. The interface bundles Inter and DM Sans under the SIL Open Font License and Lucide icon shapes under the Lucide license.
