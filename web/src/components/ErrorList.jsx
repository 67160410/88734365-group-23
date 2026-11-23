export default function ErrorList({ errors }) {
  if (!errors || errors.length === 0) {
    return null;
  }
  return (
    <ul className="errors" role="alert">
      {errors.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}
