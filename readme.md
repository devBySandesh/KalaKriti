# KalaKritii

### Draw it. Predict it. Watch physics grade you.

**Live demo:** https://kalakritii.cloud.run

Physics usually starts as a rough sketch in a notebook. Students copy the diagram, memorise the formula, and never actually see what happens.

KalaKritii turns that sketch into the lesson. Upload a hand-drawn physics diagram, verify the values it reads, predict what will happen, watch the simulation run, and then teach the concept back in your own words.

## How it works

1. **Draw** a physics diagram on paper, or pick a built-in sample.
2. **Upload** a photo or image of your diagram.
3. **Verify** the values KalaKritii reads from your sketch. You can correct anything before moving ahead.
4. **Predict** the outcome before the simulation starts. No spoilers, the readouts stay hidden until you commit to an answer.
5. **Explore** the live simulation. Change values with sliders, open and close switches, and watch every readout update.
6. **Teach it back** by typing or speaking. KalaKritii checks your explanation, points out misconceptions if it finds any, and asks one follow-up question you can answer to fix your thinking.

## What you can try

- Inclined plane
- Simple pendulum
- Projectile motion
- Electric circuits, series and parallel

## Built for real student sketches

Real notebook diagrams are messy, so KalaKritii is designed around that:

- Crossed-out values are ignored in favour of the corrected value.
- If a value is missing from your sketch, it stays missing. KalaKritii will ask you to enter it instead of quietly inventing a number.
- If a diagram is not supported yet, KalaKritii says so clearly instead of guessing.
- Teach-back works in English, Hindi and Marathi, mixed with English physics terms, the way students actually speak in class.
- A correct explanation gets no fake criticism. A wrong one gets the exact misconception named, like believing current gets used up as it passes through resistors.

## Why prediction and teach-back?

Watching a simulation is easy. Understanding it is the hard part.

Predicting first forces you to commit to an idea, so the result actually teaches you something. Teaching it back then checks whether you can explain the concept yourself, which is where real understanding shows up. The Understanding Check at the end is feedback for learning, not a mastery certificate.

## A quick example

Upload a messy parallel circuit with a crossed-out 9 V, a corrected 12 V, and one missing resistance. KalaKritii reads 12 V, refuses to invent the missing value, and waits for you to enter it. Predict whether branch currents stay the same, close the switch, and watch each branch carry its own current while the total adds up. Then explain why, and get checked on it.

## Privacy

Your uploaded diagram and voice teach-back are sent to Google Gemini for reading and assessment. They are not stored by KalaKritii. Please avoid uploading images containing personal information.

## Built with

React, TypeScript, Matter.js, Node.js, Gemini and Google Cloud Run.

Gemini helps read your sketch and assess your explanation. The physics itself always comes from deterministic equations, so the same values always produce the same result.

## Run it locally

```bash
bun install
bun run dev
```

You will need a Gemini API key set in your environment as `GEMINI_API_KEY`. Never commit your key to the repository.

## What is next

- More physics topics and diagram types
- Exam-style questions generated from your own diagram and values
- Smoother transitions showing how a hand-drawn circuit becomes the clean simulation

## Feedback

Found a diagram KalaKriti misread, or a concept it explained badly? Open an issue with the diagram and what you expected. Real student sketches are exactly what helps it improve.
