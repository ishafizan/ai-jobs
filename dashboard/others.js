// What other AI models answered to the same question (Future jobs). Uses AJ.nat (china.js) and AJ.fj (newjobs.js), which load first.
(function () {
const AJ = window.AJ, { h, html, ready } = AJ.nat, { NEW } = AJ.fj, one = (n) => dash.data(n).data, f0 = d3.format('.0f'), GRAY = 'var(--color-fg-muted)', BAND = 'color-mix(in oklab, var(--color-fg) 14%, var(--color-bg))';
const WORD = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], up = (n) => WORD[n][0].toUpperCase() + WORD[n].slice(1);
const SRC = `Answers of eight AI models, collected by hand on 26 December 2026: ChatGPT, Copilot, DeepSeek, Duck.ai, Gemini, Grok, Kimi and Qwen. Names are those of the services used. Three of them reported the same family of model, so they are not eight separate views. All were told not to search the web, and Copilot reported that it did. NotebookLM was asked too and is left out, because its answers repeated ten of the predictions on this page with the same chances. The three questions and all answers are in the public repository. Job titles: O*NET 27.1 (November 2022) and 31.1 (December 2026).`;

const chart = (el, R) => { // one row for each job: the eight answers as a band, their middle as a ring, this page as a blue dot
  el.replaceChildren(); const W = Math.max(300, el.clientWidth), small = W < 620, rowH = small ? 44 : 28, top = 44, H = top + R.length * rowH + 4, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lw = small ? 0 : AJ.measure(svg, R.map((r) => r.name)) + 10, x = d3.scaleLinear().domain([0, 100]).range([lw + 8, W - (small ? 8 : 104)]), tk = [0, 25, 50, 75, 100], cy = (i) => top + i * rowH + (small ? 30 : 14), c1 = W - 56, c2 = W - 4;
  svg.append('text').attr('class', 'muted').attr('x', small ? 0 : x(0)).attr('y', 11).text('Chance by the end of 2030');
  svg.append('text').attr('x', c1).attr('y', 11).attr('text-anchor', 'end').style('font-weight', 600).text('Here'); svg.append('text').attr('class', 'muted').attr('x', c2).attr('y', 11).attr('text-anchor', 'end').text('Others');
  svg.append('g').attr('class', 'grid').selectAll('line').data(tk).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 6).attr('y2', H); svg.append('g').attr('class', 'axis').selectAll('text').data(tk).join('text').attr('x', x).attr('y', 32).attr('text-anchor', (v) => small && !v ? 'start' : small && v === 100 ? 'end' : 'middle').text((v) => v + '%');
  const g = svg.append('g').selectAll('g').data(R).join('g'), ty = (r, i) => small ? cy(i) - 14 : cy(i) + 4;
  g.append('text').attr('x', small ? 0 : lw).attr('y', ty).attr('text-anchor', small ? 'start' : 'end').text((r) => r.name);
  g.append('line').attr('x1', (r) => x(r.lo)).attr('x2', (r) => x(r.hi)).attr('y1', (r, i) => cy(i)).attr('y2', (r, i) => cy(i)).style('stroke', BAND).style('stroke-width', 9).style('stroke-linecap', 'round');
  g.append('circle').attr('cx', (r) => x(r.after)).attr('cy', (r, i) => cy(i)).attr('r', 7).style('fill', 'var(--color-bg)').style('stroke', GRAY).style('stroke-width', 2.5);
  g.append('circle').attr('cx', (r) => x(r.ours)).attr('cy', (r, i) => cy(i)).attr('r', 5).style('fill', NEW);
  g.append('text').attr('x', c1).attr('y', ty).attr('text-anchor', 'end').style('font-weight', 600).text((r) => r.ours + '%'); g.append('text').attr('class', 'muted').attr('x', c2).attr('y', ty).attr('text-anchor', 'end').text((r) => f0(r.after) + '%');
};

dash.draw('others', (el) => {
  const N = ['others', 'others_ideas', 'others_facts']; if (!ready(el, N)) return; AJ.fj.style(); el.classList.add('nj');
  const R = one('others').slice().sort((a, b) => b.ours - a.ours || b.after - a.after), I = one('others_ideas'), f = one('others_facts')[0], get = (n) => R.find((r) => r.name === n);
  if (!el.querySelector('[data-t]')) el.replaceChildren(html(`<div class="njb"><h2>What other AI models said</h2><p class="note"><span data-t="intro"></span></p><ul class="legend"><li><span class="sw" style="border-radius:50%;background:${NEW}"></span>Chance on this page</li><li><span class="sw" style="border-radius:50%;background:var(--color-bg);outline:2px solid ${GRAY};outline-offset:-2px"></span>Middle answer of the other models</li><li><span class="sw" style="background:${BAND}"></span>Lowest to highest answer</li></ul><div class="chart" data-c="chart" role="img" aria-label="Sixteen predicted jobs: chance on this page beside the answers of eight other AI models"></div>
<ul class="note"><li><b>They were more hopeful.</b> <span data-t="hope"></span></li><li><b>Half of them judged the past badly.</b> <span data-t="past"></span></li><li><b>They doubted the two highest chances here.</b> <span data-t="doubt"></span></li><li><b>Agreement is not proof.</b> <span data-t="same"></span></li><li><b>What changed here because of them.</b> <span data-t="change"></span></li></ul></div>
<div class="njb"><h3>Work that is missing from the sixteen</h3><p class="note"><span data-t="ideas"></span></p></div><div class="grid" data-c="ideas"></div><details><summary>Sources for this section</summary><p class="note">${SRC}</p></details>`));
  const su = get('AI agent supervisor'), le = get('Legal engineer');
  const T = {intro: `On 26 December 2026, ${WORD[f.n]} other AI models got the same question about the same sixteen jobs, without seeing the chances on this page. The answers in the chart are the ones they gave after reading how often such forecasts came true in the past.`,
    hope: `Their average was ${f.first_mean}%. After they read the past rates, it fell to ${f.after_mean}%. The average on this page is ${f.ours_mean}%.`,
    past: `Each was given ${WORD[f.past_n]} job titles that were not on the US list in 2022, and asked how likely each was to be there by December 2026. ${up(f.past_yes)} were. ${up(f.worse50)} of the ${WORD[f.n]} models got a worse forecast score (Brier score) than saying 50% every time would get. Only ${WORD[f.beat]} beat saying 33% every time, which is the right share but easy to know only afterwards. ${up(f.prompt_hi)} gave "Prompt Engineer" 95% or more, and it was never added. ${up(f.past_n)} titles are few, so this is a warning and not a ranking.`,
    doubt: `Legal engineer got ${f0(le.after)}% against ${le.ours}% here, and AI agent supervisor ${f0(su.after)}% against ${su.ours}%. Two of the models expect that managers will supervise AI as one part of their job.`,
    same: 'The other models agreed with each other more than with this page. They learned from much the same text, and the predictions here also come from an AI model.',
    change: 'Job adverts were checked again for four jobs where the others were far more hopeful. Two chances rose, because adverts were found: authenticity examiner from 25% to 40%, and robot and drone fleet technician from 25% to 30%. AI auditor and building and grid cyber technician did not change.',
    ideas: `The same models were also asked to name ten jobs of their own. These ideas came up more than once and are not among the sixteen, apart from a partial overlap in the first. They have no chance here, because they have not been put through the same rule. None has a title on the US list today. Each model was asked for one job that would come to Malaysia or Southeast Asia first, which partly explains the plantation and halal ideas.`};
  for (const k in T) el.querySelector(`[data-t="${k}"]`).textContent = T[k];
  chart(el.querySelector('[data-c="chart"]'), R);
  el.querySelector('[data-c="ideas"]').replaceChildren(...I.map((r) => h('div', {className: 'job'}, h('h3', {textContent: r.idea}), h('p', {textContent: r.what}), h('p', {}, h('span', {className: 'k', textContent: 'Named by'}), `${r.n} of ${r.of} models`))));
});
dash.draw('srcom', (el) => { if (!el.firstChild) el.append(html('<details><summary>Jobs Outlook: what other AI models said</summary><p class="note">' + SRC + '</p></details>')); });
})();
