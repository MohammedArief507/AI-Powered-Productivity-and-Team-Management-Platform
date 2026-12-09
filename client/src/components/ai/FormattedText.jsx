// Shows the assistant's text. It understands only two things: **bold** and "- " bullet lines.
// Everything is shown as plain text, so nothing the AI writes can run as code.
const inline = (text) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.length > 4 && part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index}>{part.slice(2, -2)}</strong>
    ) : (
      part
    )
  );

export default function FormattedText({ text }) {
  const blocks = [];
  let items = [];

  const endList = () => {
    if (items.length > 0) blocks.push({ list: items });
    items = [];
  };

  text.split('\n').forEach((line) => {
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      items.push(bullet[1]);
    } else {
      endList();
      if (line.trim()) blocks.push({ paragraph: line });
    }
  });
  endList();

  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) =>
        block.list ? (
          <ul key={index} className="list-disc space-y-0.5 pl-5">
            {block.list.map((item, i) => (
              <li key={i}>{inline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>{inline(block.paragraph)}</p>
        )
      )}
    </div>
  );
}
