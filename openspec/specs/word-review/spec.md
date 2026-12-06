# word-review Specification

## Purpose
Lets the user re-test the words of one My words list on demand — the known words, to check they
stuck, or the words still being learned — in random order, with answers that count like any swipe.

## Requirements

### Requirement: Review button

The Words tab SHALL show a button under the list pills that reviews the active list: "Review known
words" on Known and "Review words still learning" on Still learning. It SHALL be hidden when the
active list has no words, and SHALL ignore the search text.

#### Scenario: Known list

- **WHEN** casa and mesa are known and Known is active
- **THEN** "Review known words" is shown

#### Scenario: Switching lists

- **WHEN** the user taps "Still learning · 1"
- **THEN** the button reads "Review words still learning"

#### Scenario: Empty list

- **WHEN** no word is still learning and Still learning is active
- **THEN** no review button is shown

### Requirement: Review batch

Pressing the button SHALL open a full-screen review, without the tab bar, of up to 100 words picked
at random from the list, each word once. A word is in the list by its latest swipe when the review
is dealt; answering it during the review does not take it out. Every press SHALL deal a new review.
The Swipe tab's own batch SHALL be left as it was.

#### Scenario: Small list

- **WHEN** 3 words are known and the user presses "Review known words"
- **THEN** a review of those 3 words, in random order, starts

#### Scenario: Large list

- **WHEN** 250 words are known and the user presses "Review known words"
- **THEN** the review has 100 different known words

#### Scenario: Normal batch untouched

- **WHEN** the user is part-way through a batch on the Swipe tab, does a review, and returns to the
  Swipe tab
- **THEN** the batch is still there, with the cards it had not answered — less any the review
  answered "I know it"

### Requirement: Review play

The review SHALL show the same card, flip, swipe, buttons, progress counter, and "It's a match!" as
the Swipe tab, and its header SHALL read "Review · Known" or "Review · Still learning" above the
greeting. Each answer SHALL be saved like a Swipe tab answer, so it counts for the streak and the
stats and moves the word to the list its answer puts it in.

#### Scenario: Forgotten word

- **WHEN** casa is known and the user answers "Still learning" on it in a review of Known
- **THEN** casa is listed under Still learning when the user returns to My words

#### Scenario: Counts for the streak

- **WHEN** the user's only answers today are in a review
- **THEN** today counts toward the streak and the swipes today

#### Scenario: Match in a review

- **WHEN** perro was answered "Still learning" before the review was dealt and is answered "I know
  it" in a review of Still learning
- **THEN** "It's a match!" is shown

### Requirement: Review summary

When a review round ends the summary SHALL work as the Swipe tab's batch summary, with "Continue
with the {y} left" for the words answered "Still learning" in it, except that "Next batch" SHALL deal
a new random review of up to 100 words from the list as it is then, and "Done" SHALL replace "Change
settings" and close the review, back to My words.

#### Scenario: Missed words again

- **WHEN** a review of Known ends with casa answered "Still learning" and the user presses "Continue
  with the 1 left"
- **THEN** a round with only casa starts

#### Scenario: Another review

- **WHEN** the user presses "Next batch" after reviewing all 3 known words with casa forgotten
- **THEN** a new review of the 2 words still known starts

#### Scenario: Done

- **WHEN** the user presses "Done"
- **THEN** My words is shown with its counts updated

### Requirement: Nothing to review

When the list has no words to deal the review SHALL show "Nothing to review", "This list is empty
now. Words show up here as you swipe them.", and a "Done" button that closes the review.

#### Scenario: Every learning word known

- **WHEN** the only word still learning is answered "I know it" in a review and the user presses
  "Next batch"
- **THEN** "Nothing to review" is shown

### Requirement: Leaving a review

The system back gesture or button SHALL close the review, back to My words. Answers already given
stay saved.

#### Scenario: Back mid-review

- **WHEN** the user answers 5 cards of a review and presses back
- **THEN** My words is shown and those 5 answers are saved
