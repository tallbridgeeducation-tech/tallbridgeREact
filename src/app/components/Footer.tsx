import { Link } from 'react-router';
import Brand from '../design/Brand';

export const supportHref = 'https://wa.me/message/MUXNECAUEGQRH1';
export default function Footer() {
  return <div className="tb-design"><footer className="site-footer">
    <div className="footer-content">
      <Brand />
      <nav aria-labelledby="footer-teachers"><h2 id="footer-teachers">For teachers</h2>
        <a href={supportHref}>Teach with us</a><Link to="/courses">Professional courses</Link>
        <Link to="/courses/esl">ESL teacher training</Link>
      </nav>
      <nav aria-labelledby="footer-students"><h2 id="footer-students">For students</h2>
        <Link to="/tutors">Find a tutor</Link><Link to="/kids">English for kids</Link>
        <Link to="/auth?mode=login">Student login</Link><Link to="/dashboard">My dashboard</Link>
      </nav>
      <nav aria-labelledby="footer-support"><h2 id="footer-support">Support</h2>
        <a href={supportHref}>Contact us</a><Link to="/business">Team training</Link>
        <a href="/privacy.html">Privacy policy</a>
      </nav>
    </div>
  </footer></div>;
}
