'use client';

import { useState } from 'react';
import { FolderCode } from 'lucide-react';
import CaseCode from './case-code';
import { groupFiles } from './case-model.mjs';

/** Projeto montado pelas soluções escolhidas; cada arquivo aparece na versão mais recente. */
export default function CaseApi({ files, open = false }) {
  const [name, setName] = useState(null);
  const file = files.find(item => item.file === name) || files.at(-1);
  return <details className="case-api" open={open}>
    <summary><FolderCode size={20} aria-hidden="true" /> Sua API <span>{files.length === 0 ? 'ainda vazia' : `${files.length} ${files.length === 1 ? 'arquivo pronto' : 'arquivos prontos'}`}</span></summary>
    {files.length === 0 ? <p>O código que você resolver aparece aqui.</p> : <div className="case-api-body">
      <nav aria-label="Arquivos da sua API">{groupFiles(files).map(group => <div key={group.layer}><h3>{group.layer}</h3>
        {group.files.map(item => <button type="button" key={item.file} aria-pressed={item.file === file.file} onClick={() => setName(item.file)}>{item.file}</button>)}</div>)}</nav>
      <div><h3>{file.file}</h3><CaseCode code={file.code} label={file.file} /><p>Os <code>import</code> foram omitidos para facilitar a leitura.</p></div>
    </div>}
  </details>;
}
