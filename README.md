# RePlate

RePlate is a small, zero-dependency web app that helps a household waste
less food. Households throw food away mostly because expiry dates get
forgotten; RePlate keeps those dates visible, sorted in the order things
should be cooked, so food gets used before it spoils.

## What it does

- **Track** pantry items with their expiry dates. Data stays in the
  browser (localStorage); nothing leaves the device.
- **Use-first order**: the pantry list is sorted by days left, with
  color-coded status pills: expired, urgent (2 days or less), soon
  (under a week), fresh.
- **Cook-first ideas**: a rule-based suggestion table maps common items
  to dishes that use them up (spinach -> dal palak, bananas -> banana
  bread, and so on), with generic advice (freeze / cook today / share)
  when nothing matches.
- **Outcome log and stats**: mark items as *used* or *thrown*. RePlate
  shows the running waste rate and an illustrative CO2e-avoided
  estimate.

## The environmental angle

Wasted food is a meaningful share of household waste, and food in
landfills emits methane. The app targets one concrete behavior -
forgetting what expires - and makes the cheaper, lower-waste choice the
visible default. The CO2e figure is an estimate only: 0.5 kg CO2e per
item used, an order-of-magnitude assumption chosen to be conservative
against published per-kg food-footprint ranges. It is disclosed here as
an assumption, not a measured saving.

## Run it

Open `index.html` in any modern browser. No build step, no server, no
dependencies.

## Tests

```
node tests.js
```

14 tests cover the day math (including month/year boundaries), the
status bands, use-first sorting, the recipe rules and the waste
statistics.

## Stack

Plain HTML, CSS and JavaScript. All logic lives in `core.js` as pure
functions shared between the app and the test suite.

## Disclosure

Built with AI development assistance: code, tests and documentation were
drafted by an AI assistant under the direction of the submitting
student. All claims in this README describe only what is implemented
and tested in this repository.
