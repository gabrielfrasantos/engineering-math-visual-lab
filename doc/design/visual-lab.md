---
title: "Engineering Math Visual Lab Design"
type: design
status: approved
version: 1.1.0
component: "tool-visual-lab"
date: 2026-12-26
---

| Field     | Value                              |
|-----------|------------------------------------|
| Title     | Engineering Math Visual Lab Design |
| Type      | design                             |
| Status    | approved                           |
| Version   | 1.1.0                              |
| Component | tool-visual-lab                    |
| Date      | 2026-12-25                         |

> **Implementation-blind document**: it describes behaviour, structure and responsibilities, not code.
> The [architecture document](../architecture/web-app.md) names the technology and the deployment.

---

## Responsibilities

**Is responsible for:**

- Teaching one mathematical claim per lesson, with a 3D scene that the learner controls
- Teaching what a claim is: axiom, definition, proposition, lemma, theorem, corollary and proof
- Making the learner commit to a prediction before the controls unlock
- Judging each prediction in plain words, with numbers that the app computes
- Letting the learner break one hypothesis and see what the claim no longer guarantees
- Bringing each claim back later with new numbers, and a wrong answer sooner
- Closing each track with one problem that needs every lesson of the track
- Keeping the learner's progress in the learner's own browser
- Running as a web page on a phone, a tablet and a computer, without an installation

---

## Component Details

### Part A — The learner

The learner is an engineer who has not used engineering mathematics for a long time. The learner's base in
mathematics and logic is weak.

| The app assumes                          | The app teaches                                        |
|------------------------------------------|--------------------------------------------------------|
| School algebra and the idea of a graph   | Every symbol, at its first use                         |
| Points and directions in a room          | Vectors, matrices and what they do to space            |
| Ordinary "if … then" sentences           | What "if … then" does and does not promise             |
| No programming                           | The embedded code, in a panel that starts closed       |

### Part B — The lesson

Every lesson has the same seven steps. A lesson teaches exactly one claim.

| Step       | The learner                                         | The app                                                     |
|------------|-----------------------------------------------------|-------------------------------------------------------------|
| 1. Claim   | Reads one sentence, then the same claim in symbols  | Labels its kind and lists its hypotheses and conclusion     |
| 2. Predict | Picks an answer                                     | Keeps every control locked, except the camera               |
| 3. Test    | Moves the scene                                     | Unlocks the controls and gives the verdict                  |
| 4. Break   | Switches one hypothesis off                         | Shows a case where the conclusion fails                     |
| 5. Prove   | Opens the proof sketch, or goes on                  | Names the hypothesis or earlier result behind each line     |
| 6. Keep    | Reads one sentence to remember                      | Shows an embedded use, the code, and the algorithm page if one exists |
| 7. Check   | Answers one new question                            | Gives the verdict and marks the lesson as complete          |

The proof step is the only optional step.

**Rules for the logic:**

- The test step shows examples. The app says so in every lesson: "Examples do not prove an 'every' claim. The proof does."
- A broken hypothesis removes the guarantee. It does not make the conclusion always false.
  The app shows one failing case and says "The claim no longer promises this".
- One failing case is enough to reject an "every" claim. The app calls it a counterexample.
  A case that breaks a hypothesis is a counterexample to the claim *without* that hypothesis. The app says that the theorem is still true.
- The proof is a sketch, and the app labels it as a sketch.

**Rules for the prediction:**

- There is no "I do not know" answer. The app says: "Guess. A wrong guess is useful."
- Each wrong answer represents one named misconception. "None of these" is never an answer.
- A prediction is final. The learner can leave a lesson, but cannot change an answer.

### Part C — The voice

The app is assertive. It states, instructs and judges.

| Rule                                                | The app writes                                    | The app never writes                    |
|-----------------------------------------------------|---------------------------------------------------|-----------------------------------------|
| State facts without hedges                          | "The volume does not change."                     | "The volume might stay the same."       |
| Give orders, not invitations                        | "Drag the arrow to the red corner."               | "Feel free to explore the arrow."       |
| Start each verdict with "Right." or "Wrong."        | "Wrong. You judged by the longest edge."          | "Not quite!" or "Almost there!"         |
| Name the misconception, then show the number        | "The volume factor is 2 × 1 × 0.5 = 1."           | "Let us look at this again."            |
| Judge the answer, never the person                  | "This answer ignores the thin axis."              | "You are not good at this yet."         |
| Do not praise a correct answer                      | "Right. The factors cancel."                      | "Amazing work!"                         |
| Say what is not known or not shown                  | "The scene shows one case. It proves nothing."    | "As you can see, it is always true."    |

All lessons are open. The app still gives a recommended order and says when the learner ignores it:
"This lesson uses Determinant. You have not done Determinant."

### Part D — The curriculum

The app starts with two tracks. The *control* and *signals* tracks follow, and use the same lesson contract.

**Track 1 — Foundations.** How mathematical statements work.

| Lesson                    | Kind                 | Claim                                                                                | Hypothesis to break                  | What the broken scene shows                             |
|---------------------------|----------------------|--------------------------------------------------------------------------------------|--------------------------------------|---------------------------------------------------------|
| F1 If … then              | Proposition          | If a point is in the ball, it is in the box                                          | The ball fits in the box             | A point in the ball and outside the box                 |
| F2 Every and some         | Proposition          | Every point of the box is in the ball                                                | The ball reaches the box corners     | One corner outside the ball: a counterexample           |
| F3 Axioms and definitions | Proposition          | A plane through the origin is a vector space of its own                              | The plane contains the origin        | Two arrows on the plane whose sum leaves the plane      |
| F4 Theorem to corollary   | Theorem, corollary   | (u·v)² ≤ (u·u)(v·v), so one side of a triangle is never longer than the other two    | Every axis counts as positive        | One axis counts as negative, and the inequality fails   |
| F5 Three ways to prove    | Lemma                | If two different recipes reach the same point, a recipe that is not all zero reaches the origin | Two different recipes reach the same point | One arrow leaves the plane of the others, and the loop stays open |

F1 also shows three neighbours of the claim: the converse, the inverse and the contrapositive. Only the
contrapositive is always equivalent to the claim. F1 hides the point while a question is open, because the place of the
point gives the answer away. F2 uses the same ball and box. Its random points all agree with the claim, and one corner
does not. F3 teaches what a definition, an axiom and a proposition are. Its claim is a proposition: the plane passes the
definition of a vector space. F5 proves its one claim directly, by contrapositive and by contradiction.
A *recipe* is the app's word for a set of weights in a linear combination. F5 introduces the formal term.

**Track 1 final problem.** The learner takes a false claim apart and repairs it: "Any three arrows reach every point in space."
See [Part K](#part-k--the-final-problems).

**Track 2 — Matrices.** What a matrix does to space.

| Lesson                      | Kind        | Claim                                                                                   | Hypothesis to break             | What the broken scene shows                                    |
|-----------------------------|-------------|-----------------------------------------------------------------------------------------|---------------------------------|----------------------------------------------------------------|
| M1 A matrix moves space     | Theorem     | The images of three basis arrows decide the image of every arrow                        | The map is linear               | The origin moves: the three images predict the wrong point     |
| M2 Order matters            | Proposition | Two turns about the same axis give the same result in either order                      | The axis is the same            | Two boxes that end in different positions                      |
| M3 Determinant              | Theorem     | A map scales the volume of every solid by the same factor, the size of its determinant  | The map is linear               | A stretch that grows with x: two equal cubes, two factors      |
| M4 Rank and null space      | Theorem     | Dimensions kept plus dimensions lost equals three                                       | The map is linear               | A fold, then a flat map: two arrows share an image, none is lost |
| M5 Solving equations        | Theorem     | Three planes meet in exactly one point, for every right-hand side                       | The determinant is not zero     | Three planes in a tube: no common point. Or a whole line       |
| M6 Projection               | Theorem     | The foot of the perpendicular is the closest point of the plane                         | The error is perpendicular      | A slanted drop that lands farther away                         |
| M7 Eigenvectors             | Theorem     | A symmetric matrix has three perpendicular directions that it only stretches            | The matrix is symmetric         | A turn: only its axis keeps its direction                      |
| M8 Turn, stretch, turn      | Theorem     | For every matrix, some three perpendicular arrows stay perpendicular                    | "Some" becomes "every"          | Other perpendicular arrows that do not stay perpendicular      |
| M9 Conditioning             | Theorem     | The condition number limits how much a relative input error grows                       | The matrix has an inverse       | A flattened map: no limit exists                               |

M2 also shows two half turns about perpendicular axes. They give the same result in either order. The axis
hypothesis is therefore sufficient and not necessary, and the lesson says so. M8 counts a zero arrow as
perpendicular to every arrow, because a matrix can flatten a direction to zero.

**Track 2 final problem.** A three-axis sensor has crooked axes, one axis is reversed, and its mount is turned. The learner recovers
the true arrow. See [Part K](#part-k--the-final-problems).

**Algorithm pages behind the lessons:** the app computes its own numbers. These pages give the full theory, and their
library gives the embedded code.

| Need                                         | Algorithm pages                                                                                                                       |
|----------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| Products and turns                           | [Matrix operations](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/math/MatrixOperations.md), [Quaternion](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/math/Quaternion.md)                                                 |
| Determinant, solving and inverse             | [LU decomposition](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/LuDecomposition.md), [Gaussian elimination](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/GaussianElimination.md)                          |
| Rank, null space and M8                      | [Singular value decomposition](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/SingularValueDecomposition.md)                                                              |
| Projection and fitting                       | [QR decomposition](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/QrDecomposition.md)                                                                                     |
| Eigenvectors of a symmetric matrix           | [Jacobi eigen solver](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/JacobiEigenSolver.md)                                                                                |
| Real eigenvectors of any other matrix        | [Durand-Kerner](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/DurandKerner.md) for the values, then the null space from the singular value decomposition                 |
| Conditioning                                 | [Condition number](https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/ConditionNumber.md)                                                                                     |

### Part E — Fourteen lessons in full

These examples fix the tone and the level of detail.

**M1 A matrix moves space:** the arrows e₁, e₂ and e₃ go 1 along each axis. The arrow p is any arrow. A grid on the floor moves with
the map.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If a map is linear, the images of the three basis arrows decide the image of every arrow." |
| Predict | "A linear map sends (1, 0, 0) to (1, 0.5, 0), (0, 1, 0) to (−1, 0.5, 0) and (0, 0, 1) to (0, 0.5, 1). Where does it send (2, 1, 1)?" *(1, 2, 1). (0, 1.5, 1). (2, 0.5, 1). Nobody can tell from these three images.* |
| Verdict | "Wrong. You treated each arrow as a case of its own. (2, 1, 1) is 2 · e₁ + 1 · e₂ + 1 · e₃, and a linear map keeps sums and multiples. Its image is 2 · (1, 0.5, 0) + 1 · (−1, 0.5, 0) + 1 · (0, 0.5, 1) = (1, 2, 1)." *(for "Nobody can tell")* |
| Test    | "Build the quarter turn about the z axis that sends the x axis to the y axis. Write the image of each basis arrow into its column." |
| Break   | "Switch 'linear' off. Compare the image of p with the point that the columns predict." The three images stay. The origin moves up, and the image of p leaves the predicted point. |
| Prove   | Five lines, from p = x e₁ + y e₂ + z e₃ to f(p) = A p. The second and the third line name the hypothesis: "The map is linear." |
| Keep    | "The columns of a matrix are the images of the basis arrows. Three columns hold a whole linear map. No 3 × 3 matrix holds a shift." |
| Check   | One of three: whether a map with four given images can be linear; the sign of one coordinate of an image; or whether the images of two arrows decide the image of a third one. |

The broken map keeps the images of the three basis arrows and moves the origin. A map that also moved the three images would hide the point: the
columns are the same, and the image of p is another one. If the coordinates of p add to 1, the columns still predict its image. The
break step then says so and asks for another arrow.

**M2 Order matters:** a box with one corner at the origin makes two turns. The blue box makes the first turn first. The orange box makes
the second turn first. A slider replays both turns.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Proposition.** If two turns have the same axis, both orders give the same result." |
| Predict | "Two boxes start in the same position and turn about the same axis. Box 1 turns by 90°, then by 30°. Box 2 turns by 30°, then by 90°. How far apart are the boxes at the end?" *They end in the same position. 60° apart. 120° apart. Nobody can tell without the axis.* |
| Verdict | "Wrong. You subtracted the turns. Each box makes both of them. Turns about one axis add: 90° + 30° = 120° and 30° + 90° = 120°." *(for "60° apart")* |
| Test    | "Find two turns that bring the box back to its start. Do not use a turn by 0° or by a full turn." |
| Break   | "Switch 'the same axis' off. Compare the two boxes." Then: "Now set both turns to 180° and the axes 90° apart." Both orders agree again, and the lesson says that the hypothesis is sufficient and not necessary. |
| Prove   | Five lines. The first one names the hypothesis: "Turn the view until the axis is the z axis. Why: The two turns have the same axis." |
| Keep    | "Turns about one axis add, so their order does not matter. For other matrices, the order can change the result: B A means first A, then B." |
| Check   | One of three: whether two turns about two given arrows agree in both orders; where two turns about one axis end; or which of the products B A and A B sends one point to another. |

The check gives each axis as an arrow. Two arrows can point along one line and still have different numbers, so the learner must compare
them. If they point in opposite directions, a turn about one of them is the opposite turn about the other.

**M3 Determinant:**

| Step    | Text on the screen                                                                                                                                              |
|---------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Claim   | "**Theorem.** If a map is linear, it scales the volume of every solid by the same factor. That factor is the size of the determinant."                          |
| Predict | "This matrix multiplies x by 2, then adds y to it. It keeps y and multiplies z by 0.5. What happens to the volume of the box?" *It grows. It stays the same. It shrinks.*                      |
| Verdict | "Wrong. You judged by the longest edge. Everything below the diagonal is zero, so the volume factor is the product of the diagonal: 2 × 1 × 0.5 = 1. The slant changes no volume." *(for "It grows")*                                        |
| Test    | "Make the box flat without a zero on the diagonal. Read the determinant when it is flat."                                                     |
| Break   | "Switch 'linear' off. Compare the two cubes." Then: "The map now stretches z by a factor that grows with x. Cube A: 0.5. Cube B: 1.5. No single number describes this map. The claim no longer promises this. The theorem is still true: this map is not linear."                                      |
| Prove   | Five lines. The second one names the hypothesis: "Every small cube becomes the same slanted box, only in another place. Why: The map is linear."                              |
| Keep    | "The size of the determinant is the volume factor. Zero means that the map destroys a dimension. Negative means that it turns space inside out."                            |
| Check   | A new matrix with one, two or three minus signs on the diagonal. The question asks for the volume factor and for the orientation.                                |

The matrix of the prediction has the rows (2, 1, 0), (0, 1, 0) and (0, 0, 0.5).

**M4 Rank and null space:** a cloud of dots fills a box around the origin. The matrix moves each dot. The image of space is blue. The arrows
that go to the origin are orange.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If a map is linear, the dimensions that it keeps and the dimensions that it loses add to 3." |
| Predict | "A linear map sends space onto a plane: the images of all arrows fill this plane. Which arrows does the map send to the origin?" *Only (0, 0, 0). A whole line of arrows. A whole plane of arrows. Nobody can tell without the matrix.* |
| Verdict | "Wrong. You took what the map keeps for what it loses. The map keeps 2 of the 3 dimensions, so it loses 3 − 2 = 1. The arrows that go to the origin fill a line." *(for "A whole plane")* |
| Test    | "Move p to an arrow that the map sends to the origin." Then: "Now change the matrix until only (0, 0, 0) goes to the origin." |
| Break   | "Switch 'linear' off. Compare the two numbers." The map takes the minus signs from y and z before the matrix acts. It keeps 2 dimensions and loses 0. |
| Prove   | Seven lines. The first and the third one name the hypothesis: "Sums and multiples of lost arrows go to the origin too. Why: The map is linear." |
| Keep    | "The rank counts the dimensions that a linear map keeps. The null space holds the arrows that it sends to the origin. What the map does not keep, it loses." |
| Check   | One of three: which arrows go to the origin, for three given images; whether a given arrow goes to the origin, for two given images; or what two measured numbers say about a map. |

A fold alone does not break the claim: it keeps 3 dimensions and loses 0. The fold must come before a flat map. Many matrices still reach 3
after the fold, so the matrix of the broken case is fixed. In the first check, the matrices that keep 3 dimensions differ from a flat one in one
sign only, so the learner must compute.

**M5 Solving equations:** three planes, one for each equation. The right-hand sides move the planes and do not turn them.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If the determinant is not zero, three planes meet in exactly one point, for every right-hand side." |
| Predict | "The equations of three planes have the determinant −2. While all right-hand sides are 0, the planes meet in the origin only. The right-hand sides become 1, −1 and 1. What do the planes share now?" *Exactly one point. No point. A whole line. Nobody can tell from these numbers.* |
| Verdict | "Wrong. You let a move of the planes end the meeting. A move ends it only if the determinant is 0. The determinant is −2, so every right-hand side gives exactly one point: here (0, 1, 1)." *(for "No point")* |
| Test    | "Move the common point to (1, 1, 0). Change the right-hand sides only." |
| Break   | "Switch 'determinant not zero' off. Compare the three planes." The left side of plane 3 is now made from the other two, here their sum. The planes make a tube and share no point. Then: "Now change the right-hand sides until the planes share a line." |
| Prove   | Six lines. The first one names the hypothesis: "The map of the matrix keeps the volume of a solid above 0, so it keeps all three dimensions. Why: The determinant is not zero." Two lines find a point. Three lines show that it is the only one. |
| Keep    | "If the determinant is not 0, every right-hand side has exactly one solution. If it is 0, the right-hand side decides between no solution and many." |
| Check   | One of three: how many points three given planes share; what the determinant and a common point say together; or whether a given point is on all three planes. |

The learner cannot change the left sides: another matrix could make the determinant 0 while the hypothesis is on, or the reverse. In the first
check, the left side of plane 3 is the sum or the difference of the other two, sometimes with one sign changed.

**M6 Projection:** a slanted plane through the origin holds the arrows u and v. p is a point outside the plane, and q is where a drop from p
lands. The arrow p − q is the error. A ball around p goes through q: every point inside it is closer to p than q.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** q is a point of the plane. If p − q is perpendicular to the plane, q is closer to p than every other point of the plane is." |
| Predict | "The plane slants. A drop from p straight down reaches the plane at r, 2.5 from p. The perpendicular drop reaches it at q. Which point is closer to p?" *q. r. Both are equally close. Nobody can tell without the angle of the plane.* |
| Verdict | "Wrong. You took "straight below" for "closest". The plane slants, so a shorter way leads to the side. q is 1.5 from p, and r is 2.5." *(for "r")* |
| Test    | "Look for a point r of the plane that is closer to p than q." The text squares the distances: 2.25 and 4 add to 6.25. |
| Break   | "Switch 'the error is perpendicular' off. Look at the ball." The ball now cuts the plane. "Move r into the ball." |
| Prove   | Five lines. The third one names the hypothesis: "(p − q) · (q − r) is 0. Why: The error p − q is perpendicular to the plane." |
| Keep    | "The point of a plane that is closest to p is the foot of the perpendicular from p. Its error has the dot product 0 with every arrow in the plane." |
| Check   | One of three: whether a given q is the closest point; what three measured distances say about the error; or how many points of the plane have a given distance from p. |

Here the hypothesis is also necessary: a drop that is not perpendicular never lands at the closest point. The lesson says so in the break step.

**M7 Eigenvectors:** a ball of radius 1 and an arrow p. The matrix A stretches the ball. A p is the image of p, and a thin
line shows the line of p. The line turns thick and blue when A only stretches p.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If a matrix is symmetric, it has three perpendicular directions that it only stretches." |
| Predict | "The matrix A has the rows (1.5, 0.5, 0), (0.5, 1.5, 0) and (0, 0, 0.5). It is symmetric. It sends (1, 0, 0) to (1.5, 0.5, 0), so this arrow leaves its line. How many perpendicular directions does A only stretch?" *None. One, its axis. Three. Nobody can tell without a test of every direction.* |
| Verdict | "Wrong. You took the matrix for a quarter turn. That turn keeps one line only, but this matrix is no turn. A is symmetric, so it only stretches three perpendicular directions. Here the factors are 2, 1 and 0.5." *(for "One, its axis")* |
| Test    | "Move p until A p lies on the line of p. Find all three directions." The scene names no direction. The text gives the angle between p and A p. |
| Break   | "Switch 'symmetric' off. Look at the lines that the matrix keeps." Three lines become one, the axis of a quarter turn. "Look for a second line that the turn keeps." |
| Prove   | Six lines. The first one names the hypothesis: "(A a) · b = a · (A b) for all arrows a and b. Why: The matrix is symmetric." |
| Keep    | "A symmetric matrix has three perpendicular directions that it only stretches. Arrows along them are eigenvectors, and the factors are the eigenvalues." |
| Check   | One of three: what a given matrix does to a given arrow; whether a given matrix has three such directions; or whether a matrix with two or three given directions is symmetric. |

Here the hypothesis is also necessary: a matrix with three such directions is always symmetric. The lesson says so in the break step. The turn
is a quarter turn, because a half turn is symmetric. "Only stretches" includes a factor below 1 and a negative factor. In a prediction, the
three factors have different sizes. Otherwise the stretched ball does not show the three directions.

**M8 Turn, stretch, turn:** three perpendicular arrows u, v and w. The matrix A stretches the ball of radius 1. A u, A v and A w are the
images. They are three edges of a box, and its sides are square to each other only when the images are perpendicular.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** For every matrix, some three perpendicular arrows stay perpendicular." |
| Predict | "The matrix A sends u (1, 0, 0) to (0.4, −0.8, 0), v (0, 1, 0) to (0.8, 1.2, 0) and w (0, 0, 1) to (0, 0, 0.5). The angle between A u and A v is 119.7°. A w is perpendicular to both. Now u and v turn together about w, by up to 90°. At which turn are A u and A v perpendicular?" *At no turn. At some turn between 0° and 90°. At every turn after the start. Nobody can tell without a test of each turn.* |
| Verdict | "Wrong. You took one pair of arrows for every pair. After 90°, u is in the old place of v, and v points against the old u. So the angle goes from 119.7° to 60.3°. It changes without jumps, so it is 90° on the way." *(for "At no turn")* |
| Test    | "Turn u and v until A u and A v are perpendicular." At 22.5°, the text calls the matrix a turn, a stretch by three factors and a turn. |
| Break   | "Switch 'you choose the arrows' off. Look at the images of the three arrows." The arrows go back to the axes, and their images are not perpendicular. They are a counterexample to the claim with "every" in place of "some". |
| Prove   | Six lines, from the theorem of M7 for the matrix Aᵀ A. The fourth one names the hypothesis: "Take these three arrows as u, v and w. Why: You may choose the three arrows to fit the matrix." |
| Keep    | "Every matrix sends some three perpendicular arrows to perpendicular images. So every matrix is a turn, a stretch along the three axes, and another turn." |
| Check   | One of three: how many pairs of three given images are perpendicular; which three perpendicular arrows stay perpendicular (every three, the given three, or others); or where the longest axis of the stretched ball is. Two images that are not perpendicular leave both answers open there: the third image, or no given one. |

The learner turns u and v in steps of 2.5°. In each prediction, the turn that fits is 22.5°, 45° or 67.5°, so the slider reaches it. The
hypothesis is the choice itself: with "every" in place of "some", nobody chooses.

**M9 Conditioning:** the arrow p and its image b. A small ball around b holds every error e of one size. The way back turns it into a
stretched ball around p, which holds the errors d of the solution.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If a matrix has an inverse, its condition number limits how much a relative error grows when you solve for p." |
| Predict | "The largest stretch factor of the matrix A is 1.5, and the smallest is 0.25. A stretches p by the largest one: \|b\| = 1.5 · \|p\|. You measure b with an error of 1 % of its length. Then you solve A p = b for p. How large is the error of the solution, as a part of \|p\|?" *1 %, as large as the error of b. At most 6 %. Exactly 6 %. Nobody can give a limit without the direction of the error.* |
| Verdict | "Wrong. You took a limit for the result. Only the worst direction of the error reaches it. The way back stretches an error by 1 / 0.25 at most. The relative error then grows by 1.5 / 0.25 = 6 at most, to 6 %." *(for "Exactly 6 %")* |
| Test    | "Change e until the relative error grows as much as it can." The live numbers show both relative errors and their quotient. The error is worst when d lies along the longest axis of the stretched ball. |
| Break   | "Switch 'A has an inverse' off. Look for the solutions of A q = b." The matrix flattens one direction to zero. A line of arrows q has the same image b, so an error of 0 % leaves any error in the solution. |
| Prove   | Five lines. The third one names the hypothesis: "The smallest factor is not 0, so you can divide by it. Why: The matrix has an inverse." |
| Keep    | "The condition number is the largest stretch factor divided by the smallest. When you solve for p, a relative error grows by this factor at most." |
| Check   | One of three: whether an error of a given size is possible; which of two matrices has the smaller limit; or which direction of the error moves the solution most. |

Here the hypothesis is also necessary: every matrix without an inverse sends a whole line to zero. In the scene, p always has the largest
factor. Only then can an error reach the limit, and the learner can find it with the sliders. In the checks, a rule that does not
divide fails often. Of two matrices, the one with the smaller largest factor also has the smaller smallest one, except when a matrix has the
factor 0. For the direction, neither the shortest image nor the smallest difference of the two lengths gives the answer.

**F1 If … then:** the ball and the box share their centre. The walls of the box are at 1.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Proposition.** If a point is in the ball, it is in the box." |
| Predict | "The ball has radius 1 and fits in the box. A point is in the box. You do not see where. Is it in the ball?" *Always. For some points, but not for all. Never.* |
| Verdict | "Wrong. You read the claim backwards. The point (0.9, 0.9, 0.3) is in the box, but its distance from the centre is 1.308 and the radius is 1. The centre is in both." *(for "Always")* |
| Test    | The converse, the inverse and the contrapositive, then: "Move the point out of the box. Read 'In the ball'." The live numbers say which of the four statements the point breaks. |
| Break   | "Switch 'the ball fits' off. Look at the point." The point moves into the ball and out of the box. |
| Prove   | Five lines. The third one names the hypothesis: "r is at most 1. Why: The ball fits in the box." |
| Keep    | "An 'if … then' claim promises its 'then' part only when its 'if' part is true. The contrapositive is the same claim in other words. The converse is another claim and needs its own proof." |
| Check   | One of three: a point at a given distance (is it in the box?), a point with a given largest coordinate (is it in the ball?), or a given point and the converse (does it break it?). |

**F2 Every and some:** the ball and the box of F1. The ball now reaches the corners of the box.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Proposition.** If the ball reaches the corners of the box, every point of the box is in the ball." |
| Predict | "The ball has radius 1.8. A computer drew 100 random points of the box. All 100 are in the ball. What do these 100 points alone prove?" *Every point of the box is in the ball. Most points of the box are in the ball. At least one point of the box is in the ball. Nothing.* |
| Verdict | "Wrong. You treated examples as a proof. One point in the ball proves 'at least one'. The same 100 points are also in a ball of radius 1.7, but the corner (1, 1, 1) is not: its distance is 1.732." *(for "Every")* |
| Test    | What proves and what ends an "every" claim and a "some" claim, then: "Move the point as far from the centre as the box allows." |
| Break   | "Switch 'the ball reaches the corners' off. Compare the random points with the corner." All random points stay in the ball. The corner is a counterexample. |
| Prove   | Six lines. The fifth one names the hypothesis: "The ball reaches the corners." |
| Keep    | "Examples prove an 'every' claim only if they leave nothing out. One counterexample ends it. A 'some' claim is the reverse: one example proves it, and only an argument that covers every case ends it." |
| Check   | One of three: how to settle an "every" claim, how to settle a "some" claim, or what a count of random points proves. The numbers decide whether the claim is true. |

The learner chooses how many random points the scene shows and can draw new ones. In a ball of radius 1.7, about one
point in 18 000 is outside, so random points do not find the counterexample in practice. The learner finds it by reason.

**F3 Axioms and definitions:** a tilted plane, and two arrows from the origin that end on it.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Proposition.** If a plane contains the origin, it is a vector space of its own." The conclusion spells out the definition: sums and multiples stay on the plane, and eight axioms hold there. |
| Predict | "The plane contains the origin. u ends on the plane at height 0.5. v ends on the plane at height 0.4. Where does u + v end?" *Above the plane. On the plane. It depends on how steep the plane is.* |
| Verdict | "Wrong. You added the heights and forgot that the plane climbs too. u + v ends at height 0.5 + 0.4 = 0.9. The plane has the same height there, at x = 1 and y = −0.8." *(for "Above")* |
| Test    | What a definition, an axiom and a proposition are, then: "Move v until u + v ends at the origin." The result shows why a vector space needs the origin. |
| Break   | "Switch 'the plane contains the origin' off. Look at u + v." The plane rises. The sum brings the height at the origin twice, so it misses the plane. |
| Prove   | Seven lines. The second one names the hypothesis: "d is 0, because x = y = z = 0 obeys the equation. Why: The plane contains the origin." The sixth one says why nobody proves the axioms again: every arrow of the plane is an arrow of space. |
| Keep    | "A definition is a list to check. The axioms are rules on that list. When your case passes the whole list, every theorem about vector spaces holds for it." |
| Check   | One of three: whether a plane keeps the sum of two of its arrows, whether an equation gives a vector space, or whether one multiple shows that a part of the plane is no vector space. |

The last check uses parts of the plane that contain the origin and are not vector spaces. It stops the wrong shortcut "it contains
the origin, so it is a vector space". Why nobody proves the axioms again has one answer for all numbers, so only the proof teaches it.

**F4 Theorem to corollary:** two arrows u and v from the origin, and their sum. The three make a triangle.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Theorem.** If every axis counts as positive, (u · v)² is never more than (u · u)(v · v). Then also, no side of a triangle is longer than the other two together." |
| Predict | "u has length 0.9 and v has length 0.6. v can turn to any direction. How long is u + v?" *Always 1.5. Always 1.082. Each length from 0 to 1.5, as v turns. Each length from 0.3 to 1.5, as v turns.* |
| Verdict | "Wrong. You let v cancel u. v is too short for that. v adds the most when it points the same way as u: 0.9 + 0.6 = 1.5. It takes away the most when it points the opposite way: 0.9 − 0.6 = 0.3." *(for "from 0")* |
| Test    | What a theorem and a corollary are, then: "Move v until u + v is exactly as long as u and v together." The surface of a ball around the tip of u shows every place where u + v can end. |
| Break   | "Switch 'every axis counts as positive' off. Read the numbers." z now counts as negative. The theorem fails, and one side is longer than the other two together. The app says that the picture still shows ordinary lengths. |
| Prove   | Seven lines. The first one names the hypothesis: "w · w is 0 or more for every arrow w. Why: Every axis counts as positive." Line 4 is the theorem. Lines 5 to 7 are the corollary, and line 5 uses the theorem. |
| Keep    | "A corollary follows from a theorem in a few steps. Its proof uses the theorem, so its promise needs the same hypothesis." |
| Check   | One of three: whether a reported dot product fits two lengths, what three reported sides say about the theorem, or the triangle rule for two given arrows when z counts as negative. |

A broken hypothesis does not make every triangle fail. The third check stops the wrong step from "not promised" to "false".
Both arrows then have a z part, and no sign tells the answer. What an error in a proof means has one answer for all numbers,
so no check asks it.
When z counts as negative, an arrow can have a square below 0. The app then says that the arrow has no length.

**F5 Three ways to prove:** three arrows u, v and w from the origin. A recipe says how many times to go along each. Two routes
show two recipes for one point, and a loop shows their difference.

| Step    | Text on the screen |
|---------|--------------------|
| Claim   | "**Lemma.** If two different recipes reach the same point, a recipe that is not all zero reaches the origin." |
| Predict | "The recipes (1, 0, 1) and (2, 1, 0) reach the same point. This point is not the origin. The recipe (0, 0, 0) reaches the origin. Which other recipe must reach it too?" *(3, 1, 1). (1, 1, −1). No other recipe. Nobody can tell without the numbers of u, v and w.* |
| Verdict | "Wrong. You added the recipes. The sum goes twice as far as the point. Go to the point with (2, 1, 0) and back with (1, 0, 1). You are at the origin again. Together, this is (2, 1, 0) − (1, 0, 1) = (1, 1, −1)." *(for "(3, 1, 1)")* |
| Test    | What each of the three ways supposes and what it reaches, then: "Change the first recipe until the second one is (0, 0, 0)." The first recipe is then the loop, walked the other way. |
| Break   | "Switch 'two different recipes reach the same point' off. Look at the loop." w leaves the plane of u and v. The loop stays open, and only (0, 0, 0) reaches the origin. |
| Prove   | The same lemma three times: directly, by contrapositive and by contradiction. The first and the third line name the hypothesis: "Two different recipes reach the same point." |
| Keep    | "A direct proof supposes the 'if' part. The contrapositive supposes that the 'then' part is false. Contradiction supposes both and reaches something impossible. All three prove the same claim." |
| Check   | One of three: which claim a proof proves, and in which way; whether a recipe for a point and a recipe for twice that point prove the "then" part; or what follows when only (0, 0, 0) reaches the origin. |

Two equal recipes are no failing case by themselves: the arrows can still have a recipe that is not all zero and reaches the origin.
The break step therefore lifts w. The lemma has a true converse, and the lesson says so: a proof of the converse is still no proof of
the claim. The check that asks this numbers its statements, and the numbers of the supposed and the reached statement decide.
In the two other checks, a recipe that is not doubled has the same kind of numbers, and most of the time the same signs. The learner must
double the first recipe and compare.

### Part F — The scene

The scene uses one visual language in every lesson:

| Element                | Look                                      |
|------------------------|-------------------------------------------|
| x, y and z axes        | Red, green and blue, with letters         |
| Input arrow or solid   | Grey, thin, wire outline                  |
| Output arrow or solid  | Solid colour, thick, labelled             |
| Plane                  | Pale and flat. Its edge is only the edge of the picture |
| Counterexample         | Red marker with the word "Counterexample" |
| Point that proves a "some" claim | Solid colour, with the word "Example" |
| Broken hypothesis      | Banner that names the hypothesis          |

- Colour is never the only signal. Every meaning also has a shape, a label or a word.
- The learner orbits, pans and zooms at any time, also while the controls are locked.
- A value with a step of 1 or more jumps to its new value: a whole number has no way between.
- An animation between two maps shows the change of the numbers. The app says that the path is not part of the claim.
- A step that switches the hypothesis on again changes the scene at once. A move would show the broken state under the hypothesis.
- The app obeys the reduced-motion setting of the device. The scene then jumps to the end state.
- Each scene has a start view, and one button returns to it.
- The buttons of a new step wait for half a second, so a double tap never skips a verdict.
- The scene has a light and a dark look. It follows the setting of the device.
- A device that cannot draw 3D still runs the lesson. The app says that the scene is missing.

The page has two layouts. A wide screen shows three columns:

```text
+------------------------------------------------------------------------------+
| Engineering Math Visual Lab                              [Lessons] [Progress]|
+----------------------+------------------------------------+------------------+
| Matrices 3           |                                    | Controls         |
| Determinant          |                                    |  (locked until   |
| Step 2 of 7: Predict |             3D scene               |   the prediction)|
|                      |                                    |                  |
| Claim and question   |                                    | Hypotheses       |
| ( ) Answer A         |                                    |  [x] linear      |
| ( ) Answer B         |                                    |                  |
| [ Commit ]           |                                    | Live numbers     |
+----------------------+------------------------------------+------------------+
```

A narrow screen shows one column. The scene stays at the top while the learner scrolls:

```text
+----------------------+
| Lab     [Lessons] [P]|
+----------------------+
|       3D scene       |  stays in place
+----------------------+
| Step 2 of 7: Predict |
| Claim and question   |  scrolls
| ( ) Answer A         |
| Controls             |
| Live numbers         |
+----------------------+
| [ Commit ]           |  stays in place
+----------------------+
```

- A finger on the scene turns it. A finger on the text scrolls the page.
- Every control works with touch, mouse and keyboard, and is large enough for a finger.
- A matrix shows its nine numbers. The learner picks one, and one slider changes it.

### Part G — The verdict

The app computes each correct answer when it asks the question. A lesson text never contains a hand-written result.

- Generated numbers come from a range that the lesson defines, and from a stored seed. The same seed gives the same question.
- The numbers of a check decide its right answer. The same words have more than one right answer, so nobody can answer a review
  from memory of the words.
- While a check is open, the scene hides each part that would show the answer. It hides the same parts for every check of a lesson.
  After the answer, the scene shows the numbers of the question, also when they break the hypothesis. When no scene can show
  them, the verdict says what the scene shows.
- Each question defines a margin around its decision boundary. The app rejects and redraws numbers inside the margin.
  A learner therefore never fails because of rounding.
- After 20 rejected draws the app uses a fixed set of numbers that the lesson supplies.
- The first prediction of a lesson also uses the fixed set. A repeated lesson draws new numbers.
- An algorithm can report a failure. The app then redraws. It never shows a verdict from a failed computation.

### Part H — Review

Every claim comes back at least once. A claim that went wrong comes back sooner.

| Event                                                      | Effect                                                  |
|------------------------------------------------------------|---------------------------------------------------------|
| A lesson ends for the first time, with no wrong answer     | The claim is due after 7 days                           |
| A wrong prediction, check or review answer                 | The claim is due after 1 day                            |
| A right check answer in a repeat, while the claim waits    | The same wait starts again                              |
| A right review answer                                      | The interval grows: 1, 3, 7, then 21 days               |
| A right review answer at 21 days                           | The claim leaves the reviews                            |
| A wrong answer to a claim that left                        | The claim is due after 1 day                            |
| A wrong answer in a final problem                          | The claim of the lesson of that step is due after 1 day |
| A right answer in a final problem                          | Nothing changes                                         |

- A review asks the check question of the lesson with new numbers. It never repeats the numbers of the last check or review.
  The prediction is not used: in most lessons its right answer is always the same.
- A claim comes back only after its lesson is complete.
- While claims are due, the page says so above the lesson: "2 claims are due. Do them first." The learner can continue without them.
- A review starts with the oldest due date. After each answer the learner goes on or stops.
- The verdict of a review repeats the claim and its takeaway, and says when the claim comes back.
- A review does not change the step, the numbers or the completion of the lesson. An open review question is not kept:
  the next visit asks with other numbers.
- The lesson list says when each complete lesson comes back.

### Part I — Progress

- The app stores progress after each step and each committed answer, so a closed page loses no answer.
- The next visit opens the last open lesson at the last step reached. The same holds for a final problem. The controls return to the numbers of that step.
- The record holds a fingerprint of each question and its numbers. If an update changes a question, the lesson starts again and keeps
  its completion. The app never judges an old answer against a new question.
- Progress belongs to one browser on one device. The learner moves it with an export and an import.
- The app asks the browser to keep the record. A browser can still delete it, so the app offers the export.
- The app sets an unreadable record aside, starts with empty progress and lets the learner copy the old record.
  A second unreadable record does not replace the first.
- The record holds each answer with its time. The dates of the reviews follow from these answers, so they are not stored.
- The page also reads a record of an older version, which has no reviews or no final problems.
- An older version of the page does not change a record from a newer version. It says so and runs without saving.
- Two open pages share one record. When one page saves a new step or answer, the other page takes it over.
  A lesson that did not change keeps its controls.
- If a save fails, the app says so, keeps the progress in memory and tries again at the next step.
- The record is plain text. Its last line counts the lines, so the app detects a record that is cut short.
  The app also imports a record of the earlier desktop app.
- The learner can export, import and erase all progress. An import and an erase ask first. An import that
  the app cannot read changes nothing. An export also works when the app cannot save.
- The app sends no progress, usage or personal data anywhere.

### Part J — Start-up, faults and updates

- The text of the lesson appears before the 3D scene. A slow connection never leaves an empty page.
- If the page fails to start, it says so in plain words.
- If the browser takes the 3D scene away, the app draws it again when the browser returns it.
- A new version reaches the learner with the next visit. There is no installation and no update question.
- After the first load, a lesson needs no network.

### Part K — The final problems

> **Status of this part:** approved and built.

A final problem closes a track. It is one task in several steps, and each step uses one lesson of the track. It teaches no new claim.
It opens when every lesson of its track is complete. Before that, the lesson list shows it with the lessons that are missing.

**One step.** Each step has two screens:

1. The question. The scene shows what the learner knows. The controls that give the answer are free, and the result stays hidden.
2. The verdict. It starts with "Right." or "Wrong.", names the misconception and shows the numbers. The scene shows the result.

**Three ways to answer:**

| Way   | The learner                                        | The app judges                                                    | The misconception of a wrong answer                      |
|-------|----------------------------------------------------|-------------------------------------------------------------------|----------------------------------------------------------|
| Pick  | Picks one of three or four answers                 | The answer, as in a lesson                                        | One for each answer, as in a lesson                      |
| Set   | Sets numbers with the controls of the scene        | The numbers, against its own result. It accepts every right case. | The step lists known wrong results. For any other numbers, the verdict names the rule that they break |
| Order | Moves the lines of a proof up or down with buttons | The order                                                         | The first line that uses something no line above it gives |

**Rules:**

- An answer is final, as in a lesson. After a wrong answer, the app gives the right result, and the next step starts from it.
  One mistake therefore never spoils the steps after it.
- [Part H](#part-h--review) says how a wrong answer brings a claim back. Two wrong answers for one lesson give one review.
  The final problem itself never comes back as a review.
- The last screen counts the right answers and names the lessons that come back. It gives no grade and no praise.
- The learner can leave after any step and go on later. All steps use one seed, so their numbers fit together.
- The first round uses the fixed numbers below. A repeat draws new ones. The app redraws when a right answer is not on the steps of
  the controls, or when two answers of a "Pick" step are the same. In a "Set" step, it drops a known wrong result that is right for the new numbers.
- Where the words decide, and not the numbers, the right answer of a repeat is the same. The app says so before a repeat.
- A verdict never shows the answer of a later step.
- The learner cannot commit the start state: *Commit* stays off until the learner picks an answer, changes a number or moves a line.
- If the page loads again during a question, the numbers and the lines return to their start. A committed answer stays.

**Foundations: repair a false claim.** The arrows u (1, 0, 0.5) and v (0, 1, 0.5) are fixed. The arrow w starts at (0, 0, 1).

| Step | Lesson | Way   | Question                                                                                                     | Right answer                                                             | Wrong answers |
|------|--------|-------|--------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------|---------------|
| 1    | F1     | Pick  | "Someone claims: 'Any three arrows reach every point in space.' Which 'if … then' sentence says the same?"  | "If u, v and w are arrows in space, then every point has a recipe."      | "If every point has a recipe, then there are three arrows." *(converse)* "If u, v and w are arrows in space, then some point has a recipe." *(some for every)* |
| 2    | F2     | Set   | "The claim is false. Place w so that u, v and w are a counterexample."                                       | Every w in the plane of u and v                                          | Any other w. The verdict gives a recipe for a point outside the plane of u and v. |
| 3    | F3     | Pick  | "These three arrows do not reach every point. What is still true for the points that they reach?"           | "They are a vector space. Sums and multiples stay among them."           | "They are no vector space, because points are missing." *(a vector space need not fill space)* "They are a vector space with three dimensions, because there are three arrows." *(counts arrows for dimensions)* |
| 4    | F5     | Pick  | "Which hypothesis repairs the claim, and asks for no more than it needs?"                                    | "Only the recipe (0, 0, 0) reaches the origin."                          | "No arrow is zero." "No two arrows are on one line." *(both too weak)* "The arrows are perpendicular, and none is zero." *(more than it needs)* |
| 5    | F5     | Order | "Put the lines of the proof in order."                                                                       | The order below                                                          | Any other order |
| 6    | F4     | Pick  | "The repaired claim is now a theorem. What follows at once from it and the lemma of two recipes?" | "Every point has exactly one recipe."                                    | "Every point has many recipes." *(two of them give a recipe that the hypothesis forbids)* "The three arrows are perpendicular." *(more than the hypothesis says)* "Any three arrows reach every point." *(the hypothesis is forgotten)* |

After a right answer in step 2, steps 3 and 4 use the counterexample of the learner. After a wrong one, they use w = u + v.
They also use w = u + v when the learner's w is zero, or on the line of u or of v. The weak hypotheses of step 4 would reject such a w.

The start view depends on u and v, and it shows their plane open. Seen from its edge, the plane would tell the learner where to set w.

The lines of step 5, in the right order. Each line uses the one above it, so no other order is a proof:

1. "u is not zero. Otherwise the recipe (1, 0, 0) reaches the origin. So u reaches a line."
2. "v is not on that line. Otherwise v = k u, and the recipe (k, −1, 0) reaches the origin. So u and v reach a plane."
3. "w is not in that plane. Otherwise w = a u + b v, and the recipe (a, b, −1) reaches the origin."
4. "Take any point p. Go from p along w, forwards or backwards. This line crosses the plane, because w leaves it. Call the crossing q."
5. "q is on the plane, so q is c u + d v. p is q plus some times w. So p has a recipe."

The verdict calls this a sketch. It takes one fact as given: in space, a line that leaves a plane crosses it. This fact holds because space has three dimensions.
The last screen names the hypothesis: *linear independence*.

**Matrices: recover the true arrow.** A sensor reads an arrow, such as a magnetic field. Its maker gives three readings: (1, 0, 0) reads
(1.5, 0.5, 0), (0, 1, 0) reads (0.5, 1.5, 0) and (0, 0, 1) reads (0, 0, −1). S is the matrix of the sensor.

| Step | Lesson | Way  | Question                                                                                                                              | Right answer                                    | Wrong answers |
|------|--------|------|---------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|---------------|
| 1    | M1     | Set  | "The true arrow is (2, 1, 1). Set the reading."                                                                                       | (3.5, 2.5, −1)                                  | (2, 1, 1) *(the true arrow)*. (3.5, 2.5, 1) *(the sign of the third reading is lost)*. Any other numbers: they are not the recipe (2, 1, 1) of the three readings. |
| 2    | M2     | Pick | "The mount turns the true arrow by a quarter turn about z, from x to y. Then the sensor reads it. R is the turn. Which matrix does both?" | "A = S R."                                      | "A = R S." *(reads the product from left to right)* "Both products are the same matrix." *(takes the order as free)* |
| 3    | M3     | Pick | "All true arrows with a length of 1 or less fill a ball. What do their readings fill, after A?"                                                      | "Twice the volume, and space is mirrored."      | "Twice the volume, and space is not mirrored." *(the sign is lost)* "Half the volume, and space is mirrored." *(the minus sign taken for a loss of volume)* "The same volume. A turn changes no volume." *(the sensor is forgotten)* |
| 4    | M4     | Pick | "The z axis of the sensor is old, so A can have changed. You can check A with three known arrows, the poses. Which set finds all nine numbers of A?"              | "(1, 0, 1), (0, 1, 1) and (1, 1, 0)."           | "(1, 0, 1), (0, 1, 1) and (1, 1, 2)." "(1, 0, 0), (0, 1, 0) and (1, 1, 0)." *(in both, the third pose is the sum of the others)* "Every set. Three poses are enough." *(counts poses for dimensions)* |
| 5    | M5     | Set  | "The mounted sensor reads (−2.5, 0.5, 1). Set the true arrow. Use A from step 2."                                           | (1, 2, −1)                                      | (−2.5, 0.5, 1) *(the reading)*. (−2, 1, −1) *(the mount is left out)*. Any other arrow: the verdict shows its reading beside the given one. |
| 6    | M6     | Set  | "The third row of A is now (0, b, c). Three poses give noisy third readings. Set b and c for the closest fit."                       | b = 0, c = −1.25                                | A fit through two readings that misses the third one. Any other fit: its error is not perpendicular to the plane of all fits. |
| 7    | M7     | Pick | "The symmetric matrix E collects the squared errors of many later readings: along a direction d of length 1, the mean squared error is d · E d. Along which direction is the error largest?"             | "(1, 1, 0)."                                    | "(1, −1, 0)." and "(0, 0, 1)." *(E stretches them, but less)* "(1, 0, 0)." *(the largest number of E, but E does not keep this direction)* |
| 8    | M8     | Pick | "A sends u = (1, −1, 0) to (2, 2, 0), v = (1, 1, 0) to (−1, 1, 0) and w = (0, 0, 1) to (0, 0, −1.25). The images are perpendicular too. Which sizes do the stretch factors of A have?"                               | "2, 1 and 1.25."                                | "2.828, 1.414 and 1.25." *(not divided by the length of the arrow)* "1, 1 and 1. A turn changes no length." *(the stretch between the turns is forgotten)* |
| 9    | M9     | Pick | "Each of three pose sets has its own matrix, with these stretch factors. Which set gives the smallest limit on the growth of a relative error?" | "Set 2: 1.5, 1 and 0.5."                         | "Set 1: 1.2, 0.8 and 0.3." *(the smallest factors)* "Set 3: 3, 2 and 0.6." *(the largest smallest factor)* |

The numbers behind the steps:

- **Steps 2 and 3:** A has the rows (0.5, −1.5, 0), (1.5, −0.5, 0) and (0, 0, −1). Its determinant is −2. The verdict of step 3 says that the sign tells
  that A mirrors space, and not which axis does it. The third reading of the maker shows the axis: z.
- **Step 6:** the poses are (0, 1, 0), (0, 1, 1) and (0, 0, 1). The third readings are 0.25, −1.5 and −1. The three poses lie in one plane.
  They are enough here only because the first number of the row is known. The text says so. From this step on, the third row of A is (0, 0, −1.25).
- **Step 7:** E has the rows (3, 1, 0), (1, 3, 0) and (0, 0, 1). Its factors are 4, 2 and 1.
- **Step 8:** the question asks for sizes, because A mirrors space and one factor is negative.
- **Step 9:** the limits are 1.5 / 0.5 = 3, 1.2 / 0.3 = 4 and 3 / 0.6 = 5.

The scene of the last screen shows the stretched ball of the readings beside the round ball after the correction.

The scene of step 6 shows the space of the three readings, with the letters of M6. The point p holds the readings, the plane holds all fits,
r is the fit of the learner and q is the closest fit. After a wrong answer in step 4, the scene shows the chosen poses and the one plane that holds them.

Each step has its own start view, because each scene has other arrows. The app picks the view in which the names hide each other least and
no arrow points at the learner. It looks at the right result too, so that the verdict is clear. Steps 4 and 6 have a fixed view that shows their planes open. The view stays the same from the question to the verdict. If the learner turned the scene, the next question starts with its own view.

**Controls of the "Set" steps:**

| Step          | Numbers          | Range    | Step | Start      |
|---------------|------------------|----------|------|------------|
| Foundations 2 | The three of w   | −2 to 2  | 0.5  | (0, 0, 1)  |
| Matrices 1    | Three            | −4 to 4  | 0.5  | (0, 0, 0)  |
| Matrices 5    | Three            | −4 to 4  | 0.5  | (0, 0, 0)  |
| Matrices 6    | b and c          | −2 to 2  | 0.25 | b = 1, c = 0 |

**New numbers in a repeat:**

| Numbers                      | Drawn from                                                                                                   |
|------------------------------|--------------------------------------------------------------------------------------------------------------|
| u and v                      | (1, 0, g) and (0, 1, h). g and h are −1, −0.5, 0, 0.5 or 1, and not both 0.                                  |
| The first two rows of S      | (m, n, 0) and (n, m, 0). m + n and m − n are 2 and 1, 3 and 1, 3 and 2, or 2.5 and 1.5.                      |
| The third row of S           | (0, 0, −1) or (0, 0, 1). So the sensor mirrors space in some repeats only.                                   |
| The mount                    | A quarter turn about z, from x to y or from y to x.                                                          |
| The aged third factor        | 1.25 or 0.75 times the old one.                                                                              |
| The noise of step 6          | (0.25, −0.25, 0.25) or its opposite.                                                                         |
| True arrows of steps 1 and 5 | Three whole numbers from −2 to 2, none of them 0. The two arrows differ.                                     |
| E                            | (m, n, 0), (n, m, 0) and (0, 0, k). The three factors m + n, m − n and k are different whole numbers, 1 to 6. |
| The pose sets of step 9      | Three different condition numbers from 3 to 8, in any order. The right set has the smallest, the middle or the largest smallest factor, each equally often. So no rule without a division finds it. |

Each decision is exact: the nearest wrong case is one step of a control away, so rounding never decides. The fixed numbers above are the
fallback set.

**The page.** A final problem uses the page of a lesson. The line above the title counts the steps: "Step 5 of 9". A proof to order looks like this:

```text
+--------------------------------------------+
| Final problem · Foundations                |
| Step 5 of 6: Order the proof               |
|                                            |
| 1  w is not in that plane. …     [up][down]|
| 2  u is not zero. …              [up][down]|
| 3  Take any point p. …           [up][down]|
| 4  v is not on that line. …      [up][down]|
| 5  q is on the plane. …          [up][down]|
|                                            |
| [ Commit ]                                 |
+--------------------------------------------+
```

The buttons work with touch, mouse, keyboard and screen reader. Dragging does not work with all four, so the app does not use it. The start order is never the
right one.

---

## Interfaces

### Provided

| Interface          | Purpose                                           | Contract                                                                                      |
|--------------------|---------------------------------------------------|-----------------------------------------------------------------------------------------------|
| Lesson page        | Runs one lesson at a time                         | Controls stay locked until the learner commits. The camera is never locked.                   |
| Review session     | Asks the claims that are due                      | Oldest due date first. The learner can stop after any answer.                                 |
| Progress export    | Moves progress to another browser                 | An import replaces all progress, and asks first.                                              |
| Lesson contract    | Lets a new lesson or track join the app           | A lesson that lacks one item of the *Data Model* does not pass its tests.                     |

### Required

| Interface            | Purpose                                         | Contract                                                                                        |
|----------------------|-------------------------------------------------|-------------------------------------------------------------------------------------------------|
| 3D renderer          | Draws the scene and handles the camera          | It draws solids, lines and points with correct depth. It can be missing.                        |
| Page                 | Draws the controls and the text                 | Lessons do not depend on it, so they are testable without a browser.                            |
| Browser storage      | Keeps the record                                | It can be missing, full or erased. The app then runs without it and says so.                    |
| Algorithm pages      | Give the full theory behind a lesson            | The app links to them. A lesson never copies them.                                              |
| System clock         | Decides which reviews are due                   | If the clock moves back, due dates do not change.                                               |

---

## Data Model

| Entity          | Field              | Content                                                       | Notes                                              |
|-----------------|--------------------|---------------------------------------------------------------|----------------------------------------------------|
| Lesson          | Identity           | Stable short name, track and place in the track               | Never reused for another lesson                    |
| Lesson          | Claim              | Kind, hypotheses, conclusion, plain sentence, symbols         | Exactly one claim                                  |
| Lesson          | Needs              | Earlier lessons that it uses                                  | No cycles                                          |
| Lesson          | Scene              | Objects, controls, start view                                 | Every meaning has a shape, a label or a word       |
| Lesson          | Break              | One hypothesis, and a case that fails without it              | The failing case is tested                         |
| Lesson          | Proof sketch       | Ordered lines, each with its reason                           | The reason is a hypothesis or an earlier result    |
| Lesson          | Keep               | One sentence, embedded use, algorithm page if one exists, code extract | The code extract comes from the toolbox            |
| Question        | Answers            | One right answer and two to four wrong answers                | Each wrong answer names its misconception          |
| Question        | Numbers            | Ranges, margin and a fixed fallback set                       | The fallback set is outside the margin             |
| Attempt         | Result             | Lesson, step or review, seed, chosen answer, verdict, time    | Written at commit                                  |
| Bookmark        | Position           | Lesson, step, completion, seeds, fingerprints, answers        | One per lesson                                     |
| Final problem   | Steps              | Ordered steps, each with one lesson, one way to answer and one result | Every lesson of the track has a step                |
| Problem mark    | Position           | Problem, step, completion, seed, fingerprint, answers         | One per final problem                              |
| Problem attempt | Result             | Problem, step, lesson, seed, answer as text, verdict, time    | The answer is a choice, numbers or an order. It never replaces the seed of the last check |
| Review entry    | Schedule           | Claim, interval in days, due date                             | At most one entry per claim. Computed from the attempts |
| Progress record | Version            | Version of the record layout                                  | A newer version is read-only for an older app      |

---

## State Machine

One lesson:

```mermaid
stateDiagram-v2
    [*] --> Claim
    Claim --> Predict : Claim read
    Predict --> Test : Answer committed
    Test --> Break : Verdict read
    Break --> Prove : Learner opens the proof
    Break --> Keep : Learner goes on
    Prove --> Keep : Proof read
    Keep --> Check : Learner goes on
    Check --> Complete : Answer committed
    Complete --> [*]
```

- The controls are locked in *Claim*, *Predict* and *Check*. They unlock in *Test* and stay unlocked until *Check*.
- A learner who leaves before *Complete* returns to the last step reached. A committed answer stays committed.
- A learner can repeat a complete lesson. The repeat uses new numbers and does not remove the completion.

One final problem:

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Question : Every lesson of the track is complete
    Question --> StepVerdict : Answer committed
    StepVerdict --> Question : Next step
    StepVerdict --> Result : Last step
    Result --> Question : Repeat with new numbers
    Result --> [*]
```

---

## Sequence Diagrams

One prediction, from question to verdict:

```mermaid
sequenceDiagram
    participant Learner
    participant Lesson
    participant Mathematics
    participant Scene
    participant Progress
    Lesson->>Mathematics: Compute the answer for drawn numbers
    Mathematics-->>Lesson: Result, outside the margin
    Lesson->>Scene: Show the start state, controls locked
    Lesson->>Learner: Ask the question
    Learner->>Lesson: Commit an answer
    Lesson->>Progress: Store the attempt
    opt Answer is wrong
        Lesson->>Progress: The claim is due after 1 day
    end
    Lesson->>Scene: Unlock the controls
    Lesson->>Learner: Verdict, misconception, number
```

---

## Block Diagram

```mermaid
graph LR
    Catalogue[Lesson catalogue] --> Runner[Lesson runner]
    Runner --> Judge[Judge]
    Judge --> Mathematics[Mathematics]
    Runner --> Scene[Scene description]
    Scene --> Mathematics
    Runner --> Progress[Progress and reviews]
    Progress --> Runner
    Progress --> Storage[Browser storage]
    Runner --> Page[Page]
    Scene --> Renderer[3D renderer]
    Renderer --> Page
```

A lesson describes its scene as a list of shapes and labels. The renderer draws that list. The catalogue, runner, judge,
scene description and progress parts do not depend on the page or the renderer. Tests run a complete lesson without a browser.

---

## Constraints & Limitations

| Constraint             | Value / Description                                                                                                                          |
|------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| Frame rate             | At least 30 frames per second on a current phone. The app draws only when something changes, to save the battery.                           |
| Transparent solids     | Two transparent solids that cross can draw in the wrong order. A scene keeps them apart.                                                      |
| Repeated eigenvalues   | The two computed values of a repeated pair can differ slightly, or gain a small imaginary part. The margin keeps these cases out of questions. |
| Precision              | Double precision. The screen shows three decimals. Tests compare each answer with an independent reference.                                  |
| Code extract           | The build does not compile the extract. The desktop version compiled and ran the extracts of F1, F2 and M3.                       |
| Dimensions             | Three at most. A picture cannot show more, and the app says when a claim also holds in higher dimensions.                                    |
| Formulas               | Text symbols and number grids only, no typeset formulas. The font of the device draws the symbols.                                           |
| Language               | English. The text of a lesson belongs to the lesson. The names of steps and controls belong to the page.                                             |
| Platforms              | Current versions of Chrome, Edge, Firefox and Safari, on phones, tablets and computers. The page needs a width of 360 pixels.               |
| Kept progress          | Safari deletes stored data after seven days of use without a visit to the page. The export is the only protection.                          |
| Learner profile        | One learner per browser profile.                                                                                                             |
