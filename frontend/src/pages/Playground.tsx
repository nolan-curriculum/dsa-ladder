import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getTopic } from "../data/curriculum";
import { FREE_JS, FREE_PY, templateFor } from "../data/jsTemplates";
import { useProgress } from "../store";
import Workspace from "../components/Workspace";

export default function Playground() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  const { data, setLang } = useProgress();
  const lang = data.lang;
  const starter = topic ? templateFor(topic, lang) : lang === "python" ? FREE_PY : FREE_JS;
  const [code, setCode] = useState(starter);
  useEffect(() => setCode(starter), [starter]);
  return (
    <div className="page page-wide">
      <header className="page-head">
        <div>
          <h1>Playground</h1>
          <p className="lede">{topic ? `Template from ${topic.title}.` : "Write Python or JavaScript and trace it line by line."}</p>
        </div>
      </header>
      <div className="play-ws"><Workspace code={code} onCodeChange={setCode} starter={starter} lang={lang} onLang={setLang} fileBase="playground" /></div>
    </div>
  );
}
