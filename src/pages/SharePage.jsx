import { Link } from 'react-router-dom';
import '../styles/Share.css';

export default function SharePage() {
  return (
    <div className="standalone-page">
      <div>
        <h1>Share</h1>
        <p>This page is under construction.</p>
        <Link to="/home">Back to Home</Link>
      </div>
    </div>
  );
}
