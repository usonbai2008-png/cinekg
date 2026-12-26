import { Link } from 'react-router-dom';
import logo from '../../assets/logo.jpg';

export function Logo() {
  return (
    <Link to="/" className="logo">
      <img src={logo} alt="CineKG" width={512} height={156} />
    </Link>
  );
}
