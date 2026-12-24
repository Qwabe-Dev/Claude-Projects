/* Erlang C: the chance a caller has to wait, and for how long.
   calls = calls an hour, aht = average handle time in seconds, n = agents. */
(function (root) {
  function waitChance(n, a) {
    if (n <= a) return 1;
    let b = 1;                                   // Erlang B, built up one agent at a time
    for (let i = 1; i <= n; i++) b = a * b / (i + a * b);
    return b / (1 - (a / n) * (1 - b));
  }
  function plan(calls, aht, n, within) {
    const load = calls * aht / 3600;             // hours of talking arriving each hour
    if (n <= load) return { load, stable: false, level: 0, wait: Infinity, busy: 1, queue: Infinity };
    const pw = waitChance(n, load);
    const wait = pw * aht / (n - load);
    return { load, stable: true, level: 1 - pw * Math.exp(-(n - load) * within / aht), wait, busy: load / n, queue: calls * wait / 3600 };
  }
  function agentsFor(calls, aht, within, target) {
    let n = Math.floor(calls * aht / 3600) + 1;
    while (plan(calls, aht, n, within).level < target) n++;
    return n;
  }
  const api = { waitChance, plan, agentsFor };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Erlang = api;
})(this);
