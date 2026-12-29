import LogicRoom, { RoomLayer } from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';
import { fileSheet } from './git-file-sheet.mjs';

const scene = logicScenes.studio, { width, height, matrix } = scene.panel, frame = scene.frame;
/** Cada arquivo é levado por uma pessoa, sempre a mesma. A ordem é a do git status. */
const carriers = ['andre', 'bruno-raphael', 'gilberto'];
const labels = { NEW: ['novo', '#fff'], STAGED: ['preparado', '#ffc64a'], SAVED: ['guardado', '#9fd08a'], CHANGED: ['mudou', '#ffb3a1'] };

const place = (file, index) => `${file.status === 'STAGED' ? 's' : 'f'}${index}`;
const people = files => files.map((file, index) => ({ person: carriers[index], place: place(file, index) }));

function describe({ files, history, repository }, [first, second]) {
  const list = files.map(f => `${f.name}, ${labels[f.status][0]}`).join('; ');
  return `Estúdio de fotos. Painel: ${first}; ${second}. Arquivos: ${list}. ${!repository ? 'A pasta ainda não é um repositório.' : history.length ? `Fotos no histórico: ${history.map(c => `${c.id}, ${c.message}`).join('; ')}.` : 'O histórico está vazio.'}`;
}

const start = { files: ['README.md', 'jogo.py', 'senhas.txt'].map(name => ({ name, status: 'NEW' })), history: [], repository: false, display: ['Estúdio', 'de fotos'] };

/** Estúdio: git add leva o arquivo ao palco, git commit tira a foto e ela vai para a parede do histórico. */
export default function GitStudio({ state, previous, motion }) {
  const now = state || start, { files, history, repository, display: [first, second] } = now;
  const paths = crowdPaths(scene.places, people(files), previous ? people(previous.files) : undefined).map((walk, index) => ({ ...walk, above: fileSheet(files[index].name, ...labels[files[index].status]) }));
  return <LogicRoom scene={scene} label={describe(now, now.display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} />}
    front={<><RoomLayer src={scene.layers.frente} />{state?.flash && motion.animate && <span key={`${history.length}-${motion.clock}`} className="git-flash" aria-hidden="true" />}</>}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .36} fontSize={panelFontSize(first, 380, 42)}>{first}</text>
      <text key={`a-${second}`} x={width / 2} y={height * .74} fontSize={panelFontSize(second, 380, 50)}>{second}</text>
    </g>
    {scene.frames.map((plane, index) => { const commit = history[index]; return <g key={index} transform={`matrix(${plane.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      {commit && <rect className="git-photo" x="8" y="8" width={frame.width - 16} height={frame.height - 16} />}
      <text key={commit?.id || String(repository)} className="is-plate" x={frame.width / 2} y={frame.height * (commit ? .36 : .5)} fontSize={commit ? 42 : 30}>{commit ? commit.id : repository ? 'vazio' : 'fechado'}</text>
      {commit && <text className="is-plate" x={frame.width / 2} y={frame.height * .72} fontSize="30">{commit.files.length === 1 ? '1 arquivo' : `${commit.files.length} arquivos`}</text>}
    </g>; })}
  </LogicRoom>;
}
