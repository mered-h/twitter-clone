import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <p className="text-5xl text-red-500 bg-blue-300">hello from app.jsx</p>
      <button className="btn btn-primary btn-circle">Default</button>
    </>
  );
}

export default App;
