import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';
import { fileSheet } from './git-file-sheet.mjs';

const scene = logicScenes.archive, { width, height, matrix } = scene.panel, { frame, sheet } = scene;
/** Cada arquivo é levado por uma pessoa, sempre a mesma. A ordem é a do git status. */
const carriers = ['bruno-raphael', 'andre', 'gilberto'];
const labels = { NEW: ['novo', '#fff'], SAVED: ['guardado', '#9fd08a'], CHANGED: ['mudou', '#ffb3a1'], IGNORED: ['ignorado', '#cfc7bc'] };

/** Quem mudou vai à mesa de comparação; quem é ignorado sai da pasta, mas continua na sala. */
const place = ({ status }, index) => status === 'IGNORED' ? `g${index}` : status === 'CHANGED' && !index ? 'd0' : `f${index}`;
const people = files => files.map((file, index) => ({ person: carriers[index], place: place(file, index) }));

/** O commit de git revert mostra na parede qual foto ele desfaz. */
const detail = ({ message }, history) => message.startsWith('Revert "') ? `desfaz ${history.find(photo => `Revert "${photo.message}"` === message)?.id}` : message;

/** Primeira linha diferente entre as duas versões, com os sinais do git diff. */
function sheetLines(compare) {
  const line = compare?.lines.find(({ before, after }) => before !== after); if (!line) return [];
  return [line.before && ['is-old', `- ${line.before}`], line.after && ['is-new', `+ ${line.after}`]].filter(Boolean);
}

function describe({ files, history, ignore, compare }, [first, second]) {
  const list = files.map(f => `${f.name}, ${labels[f.status][0]}`).join('; ');
  return `Arquivo de fotos. Painel: ${first}; ${second}. Arquivos: ${list}. ${ignore.length ? `O .gitignore lista ${ignore.join(', ')}.` : 'Não há .gitignore.'} Fotos no histórico: ${history.map(c => `${c.id}, ${c.message}`).join('; ') || 'nenhuma'}.${compare ? ` Na mesa: ${sheetLines(compare).map(([, text]) => text).join('; ')}.` : ''}`;
}

const start = { files: ['jogo.py', 'notas.txt', 'senhas.txt'].map((name, index) => ({ name, status: index ? 'NEW' : 'SAVED' })), history: [], ignore: [], compare: null, display: ['Arquivo', 'de fotos'] };

/** Arquivo de fotos: git diff compara na mesa, .gitignore deixa arquivos de fora e git revert acrescenta uma foto. */
export default function GitArchive({ state, previous, motion }) {
  const now = state || start, { files, history, compare, display: [first, second] } = now, lines = sheetLines(compare);
  const paths = crowdPaths(scene.places, people(files), previous ? people(previous.files) : undefined).map((walk, index) => ({ ...walk, above: fileSheet(files[index].name, ...labels[files[index].status]) }));
  return <LogicRoom scene={scene} label={describe(now, now.display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} />}
    front={state?.flash && motion.animate && <span key={`${history.length}-${motion.clock}`} className="git-flash" aria-hidden="true" />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .36} fontSize={panelFontSize(first, 380, 42)}>{first}</text>
      <text key={`a-${second}`} x={width / 2} y={height * .74} fontSize={panelFontSize(second, 380, 50)}>{second}</text>
    </g>
    {scene.frames.map((plane, index) => { const photo = history[index], note = photo && detail(photo, history); return photo && <g key={photo.id} transform={`matrix(${plane.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <rect className="git-photo" x="3" y="3" width={frame.width - 6} height={frame.height - 6} />
      <text className="is-plate" x={frame.width / 2} y={frame.height * .34} fontSize="34">{photo.id}</text>
      <text className="is-plate" x={frame.width / 2} y={frame.height * .75} fontSize={panelFontSize(note, frame.width - 14, 22)}>{note}</text>
    </g>; })}
    <g transform={`matrix(${sheet.matrix.join(' ')})`} dominantBaseline="central">
      {lines.length ? lines.map(([kind, text], index) => <text key={text} className={`git-sheet ${kind}`} x="12" y={sheet.height * (lines.length === 1 ? .5 : .28 + index * .46)} fontSize={panelFontSize(text, sheet.width - 24, 34)}>{text}</text>)
        : <text className="git-sheet" x={sheet.width / 2} y={sheet.height / 2} textAnchor="middle" fontSize="25">mesa de comparação</text>}
    </g>
  </LogicRoom>;
}
