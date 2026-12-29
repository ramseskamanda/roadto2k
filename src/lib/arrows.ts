// Chess.com-style arrows and square highlights. Chessground draws a <line> per arrow and a <circle> per
// marked square; this turns them into Chess.com's shapes before the browser paints, so drawing, erasing
// and flipping stay Chessground's job.

// In squares, measured from Chess.com: where the arrow starts, half its width, half the head's width, the head's length.
const START = 0.37, W = 0.11, HEAD = 0.26, TIP = 0.36;

const straight = (n: number) => `M${START},${-W}H${n - TIP}V${-HEAD}L${n},0L${n - TIP},${HEAD}V${W}H${START}Z`;
/** Two squares along x, then one along y. */
const knight = `M${START},${-W}H${2 + W}V${1 - TIP}H${2 + HEAD}L2,1L${2 - HEAD},${1 - TIP}H${2 - W}V${W}H${START}Z`;

function shape(line: SVGLineElement): SVGPathElement {
  const at = (a: string) => +line.getAttribute(a)!;
  // The line stops short of the target, but always inside it: its square's centre is the nearest half.
  const centre = (n: number) => Math.round(n - 0.5) + 0.5;
  const x = at('x1'), y = at('y1'), dx = centre(at('x2')) - x, dy = centre(at('y2')) - y;
  const long = Math.max(Math.abs(dx), Math.abs(dy)), short = Math.min(Math.abs(dx), Math.abs(dy));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  if (long === 2 && short === 1) {
    // Turn the drawing so its x runs along the long leg and its y along the short one.
    const [a, b, c, d] = Math.abs(dx) === 2 ? [dx / 2, 0, 0, dy] : [0, dy / 2, dx, 0];
    path.setAttribute('d', knight);
    path.setAttribute('transform', `matrix(${a} ${b} ${c} ${d} ${x} ${y})`);
  } else {
    path.setAttribute('d', straight(Math.hypot(dx, dy)));
    path.setAttribute('transform', `translate(${x} ${y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`);
  }
  path.setAttribute('fill', line.getAttribute('stroke')!);
  path.setAttribute('opacity', line.getAttribute('opacity')!);
  return path;
}

/** Fills marked squares. They go in the layer under the pieces; board.css hides the circles they come from. */
function highlight(board: HTMLElement) {
  const under = board.querySelector('.cg-shapes-below');
  if (!under) return;
  let marks = under.querySelector<SVGGElement>('.marks');
  if (!marks) {
    marks = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    marks.classList.add('marks');
    under.append(marks);
  }
  const squares = [...board.querySelectorAll('.cg-shapes circle')]
    // A fainter circle is a drag that has only just begun, and will usually turn into an arrow.
    .filter((c) => c.getAttribute('opacity') !== '0.9')
    .map((c) => `<rect x="${+c.getAttribute('cx')! - 0.5}" y="${+c.getAttribute('cy')! - 0.5}" width="1" height="1" fill="${c.getAttribute('stroke')}"/>`)
    .join('');
  if (marks.dataset.squares === squares) return;
  marks.dataset.squares = squares;
  marks.innerHTML = squares;
}

export function chessComMarks(board: HTMLElement) {
  new MutationObserver(() => {
    for (const line of board.querySelectorAll<SVGLineElement>('.cg-shapes line')) line.replaceWith(shape(line));
    highlight(board);
  }).observe(board, { childList: true, subtree: true });
}
