import { Link } from 'react-router';

export default function Brand() {
  return <Link className="brand" to="/" aria-label="Tall Bridge Education home">
    <img src="/media/tall-bridge-logo.webp" width="38" height="48" alt="" />
    <span>Tall Bridge <small>EDUCATION</small></span>
  </Link>;
}
