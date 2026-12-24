# Andile Gumede: portfolio

**Live:** https://qwabe-dev.github.io/Claude-Projects/

My work running contact centre teams, with the figures behind it and a staffing calculator you can use.

## The staffing calculator

Set the agents, calls an hour and handle time. It shows how many callers get answered in time and how many agents you need to hit a target. Below it, the same queue plays out caller by caller.

It uses Erlang C, the standard queueing formula for contact centres:

```
load           = calls per hour × handle time ÷ 3600
service level  = 1 − P(wait) × e^(−(agents − load) × target seconds ÷ handle time)
average wait   = P(wait) × handle time ÷ (agents − load)
```

Erlang C assumes random arrivals and callers who never hang up, so real rotas need extra cover for breaks and absence. The tests check it against the direct formula and against 400,000 simulated calls.

## Run it

There's no build step and nothing to install.

```bash
python3 -m http.server 8000
node --test js/erlang.test.js
```

## Files

- `index.html`, `css/site.css`: the page
- `js/erlang.js`: the queueing maths
- `js/site.js`: charts, calculator, simulation and contact form
- `assets/`: portrait, CV, icons, share image and the Archivo font (SIL Open Font License)

Built with help from Claude.
