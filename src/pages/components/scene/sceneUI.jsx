export function SceneUI({ dialogue }) {
  if (!Array.isArray(dialogue)) return null;

  return (
    <div>
      {dialogue.map((item, index) => (
        <p key={index}>
          <strong>{item.speaker}:</strong> {item.text}
        </p>
      ))}
    </div>
  );
}
