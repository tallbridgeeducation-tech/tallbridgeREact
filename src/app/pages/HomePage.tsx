import { useLanguage } from '../i18n/LanguageProvider';
import React from 'react';
import HeroMedia from '../design/HeroMedia';
import { Link } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

export default function HomePage() {
  const { t } = useLanguage();
  return <div className="tb-design"><div className="home-page">
  <Nav />
  <main>
    <section className={"hero"} aria-labelledby={"hero-title"}>
      <HeroMedia />
      <div className={"copy"}>
        <h1 id={"hero-title"}>{t("A world of possibility.")}<br /><span>{t("Make it yours.")}</span></h1>
        <p className={"intro"}>{t("Speak with confidence, connect with people, learn English for the life you want to lead.")}</p>
        <Link className={"cta"} to={"/auth?mode=signup"}>{t("Get started")}</Link>
      </div>
    </section>
    <section className={"home-section home-about home-width"} id={"about"} aria-labelledby={"about-title"}>
      <div className={"home-about-heading"}>
        <p className={"home-eyebrow"}>{t("About Tall Bridge Education")}</p>
        <h2 id={"about-title"}>{t("English for the moments that matter.")}</h2>
      </div>
      <div className={"home-about-copy"}>
        <p>{t("We’re an online English learning platform for children, adults, and teams. Our work starts with a simple belief: talent is everywhere, and language can help more people access opportunity.")}</p>
        <p>{t("We help learners practise the English they’ll actually use, whether they’re raising a hand in class, starting a conversation in a new place, or helping a customer understand what happens next.")}</p>
      </div>
    </section>

    <section className={"home-section home-width"} aria-labelledby={"pathways-title"}>
      <h2 id={"pathways-title"}>{t("Find the right place to start")}</h2>
      <div className={"home-pathways"}>
        <article className={"home-pathway"}>
          <img src={"/media/kids-lesson.webp"} width={"1100"} height={"618"} alt={t("")} loading={"lazy"} />
          <div><h3>{t("English for kids")}</h3><p>{t("Build reading, writing, and speaking confidence through stories, games, and one-to-one practice.")}</p><Link to={"/kids"}>{t("Explore Kids")}</Link></div>
        </article>
        <article className={"home-pathway"}>
          <img src={"/media/home-conversation.webp"} width={"900"} height={"506"} alt={t("")} loading={"lazy"} />
          <div><h3>{t("Everyday English")}</h3><p>{t("Work with a tutor on the conversations you want to have, from meeting new people to speaking up at work.")}</p><Link to={"/tutors?audience=Adults+%26+business"}>{t("Browse adult tutors")}</Link></div>
        </article>
        <article className={"home-pathway"}>
          <img src={"/media/business-coaching.webp"} width={"1100"} height={"618"} alt={t("")} loading={"lazy"} />
          <div><h3>{t("English for customer support")}</h3><p>{t("Coach your team to handle calls, chats, complaints, and handovers with clarity and empathy.")}</p><Link to={"/business"}>{t("Explore team training")}</Link></div>
        </article>
      </div>
    </section>

    <section className="home-section home-width course-invitation"><h2>{t("Ready to teach English?")}</h2><p>{t("Explore our professional ESL teacher training and build the skills to teach online.")}</p><Link className="cta" to="/courses">{t("Explore professional courses")}</Link></section>
    <section className={"home-width home-formula"} id={"our-formula"} tabIndex={-1} aria-labelledby={"home-formula-title"}>
      <div><h2 id={"home-formula-title"}>{t("Our Formula")}</h2><p>{t("Start with what you want to do in English. Then practise it.")}</p></div>
      <ol>
        <li><strong>{t("Choose a goal")}</strong><span>{t("Pick a skill or a situation you want to feel more confident in.")}</span></li>
        <li><strong>{t("Practise with a tutor")}</strong><span>{t("Work through a conversation or task that matters to you.")}</span></li>
        <li><strong>{t("Use your feedback")}</strong><span>{t("Take one thing you learned into your next conversation.")}</span></li>
      </ol>
    </section>
  </main>
  <Footer />
  </div></div>;
}
