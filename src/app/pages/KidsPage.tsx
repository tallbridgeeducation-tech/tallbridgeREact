import { useLanguage } from '../i18n/LanguageProvider';
import React from 'react';
import { useTabs } from '../design/useTabs';
import { Link } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

export default function KidsPage() {
  const { t } = useLanguage();
  const tabs = useTabs(['tab-reading', 'tab-writing', 'tab-speaking', 'tab-school']);
  return <div className="tb-design"><div className="kids-page">
  <Nav />
  <main>
    <section className={"kids-hero kids-width"} aria-labelledby={"kids-heading"}>
      <div className={"kids-copy"}>
        <p className={"kids-label"}>{t("Tall Bridge Kids")}</p>
        <h1 id={"kids-heading"}>{t("Big ideas.")}<br />{t("Braver English.")}</h1>
        <p className={"kids-lead"}>{t("Help your child find the words to tell a story, join a classroom discussion, or make a new friend. Explore one-to-one online English practice built around the way children learn.")}</p>
        <Link className={"kids-button"} to={"/kids/tutors"}>{t("Book a session")}</Link>
      </div>
      <figure className={"kids-figure"}>
        <img src={"/media/kids-lesson.webp"} width={"1100"} height={"618"} alt={t("A young learner and an adult tutor on a video call")} />
      </figure>
    </section>
    <section className={"kids-skills kids-width"} aria-labelledby={"skills-heading"}>
      <h2 id={"skills-heading"}>{t("How we support our kiddies")}</h2>
      <p>{t("Every child starts somewhere different. We build lessons around what your child already knows and what they’re ready to try next.")}</p>
      <div className={"skill-tabs"} role={"tablist"} aria-label={t("English skills")}>
        <button type={"button"} id={"tab-reading"} role={"tab"} aria-controls={"skill-reading"} aria-selected={tabs.selected === "tab-reading"} tabIndex={tabs.selected === "tab-reading" ? 0 : -1} onClick={() => tabs.setSelected("tab-reading")} onKeyDown={tabs.onKeyDown}>{t("1. Reading")}</button>
        <button type={"button"} id={"tab-writing"} role={"tab"} aria-controls={"skill-writing"} aria-selected={tabs.selected === "tab-writing"} tabIndex={tabs.selected === "tab-writing" ? 0 : -1} onClick={() => tabs.setSelected("tab-writing")} onKeyDown={tabs.onKeyDown}>{t("2. Writing")}</button>
        <button type={"button"} id={"tab-speaking"} role={"tab"} aria-controls={"skill-speaking"} aria-selected={tabs.selected === "tab-speaking"} tabIndex={tabs.selected === "tab-speaking" ? 0 : -1} onClick={() => tabs.setSelected("tab-speaking")} onKeyDown={tabs.onKeyDown}>{t("3. Speaking and listening")}</button>
        <button type={"button"} id={"tab-school"} role={"tab"} aria-controls={"skill-school"} aria-selected={tabs.selected === "tab-school"} tabIndex={tabs.selected === "tab-school" ? 0 : -1} onClick={() => tabs.setSelected("tab-school")} onKeyDown={tabs.onKeyDown}>{t("4. School support")}</button>
      </div>
      <article className={"skill-panel"} id={"skill-reading"} role={"tabpanel"} aria-labelledby={"tab-reading"} tabIndex={0} hidden={tabs.selected !== "tab-reading"}>
        <div className={"skill-art"}><img src={"/media/kids-skill-1.webp"} width={"640"} height={"427"} alt={t("")} /></div>
        <div className={"skill-copy"}><h3>{t("Reading")}</h3><p>{t("From picture books to reading with understanding.")}</p><ul><li>{t("Read aloud with more fluency")}</li><li>{t("Work out unfamiliar words from context")}</li><li>{t("Retell a story and explain what might happen next")}</li></ul></div>
      </article>
      <article className={"skill-panel"} id={"skill-writing"} role={"tabpanel"} aria-labelledby={"tab-writing"} tabIndex={0} hidden={tabs.selected !== "tab-writing"}>
        <div className={"skill-art"}><img src={"/media/kids-skill-2.webp"} width={"640"} height={"427"} alt={t("")} /></div>
        <div className={"skill-copy"}><h3>{t("Writing")}</h3><p>{t("Turn small ideas into writing they’re proud to share.")}</p><ul><li>{t("Build clear sentences with the right words")}</li><li>{t("Practise grammar and punctuation as they write")}</li><li>{t("Plan stories and put ideas in order")}</li></ul></div>
      </article>
      <article className={"skill-panel"} id={"skill-speaking"} role={"tabpanel"} aria-labelledby={"tab-speaking"} tabIndex={0} hidden={tabs.selected !== "tab-speaking"}>
        <div className={"skill-art"}><img src={"/media/kids-skill-3.webp"} width={"640"} height={"427"} alt={t("")} /></div>
        <div className={"skill-copy"}><h3>{t("Speaking and listening")}</h3><p>{t("Give children space to find their voice in English.")}</p><ul><li>{t("Practise pronunciation through games")}</li><li>{t("Take turns, ask questions and keep a conversation going")}</li><li>{t("Listen for details and explain ideas in their own words")}</li></ul></div>
      </article>
      <article className={"skill-panel"} id={"skill-school"} role={"tabpanel"} aria-labelledby={"tab-school"} tabIndex={0} hidden={tabs.selected !== "tab-school"}>
        <div className={"skill-art"}><img src={"/media/kids-skill-4.webp"} width={"640"} height={"427"} alt={t("")} /></div>
        <div className={"skill-copy"}><h3>{t("School support")}</h3><p>{t("Build the English children can use in the classroom.")}</p><ul><li>{t("Follow instructions and ask for clarification")}</li><li>{t("Practise the language used in school subjects")}</li><li>{t("Explain an answer or prepare a short presentation")}</li></ul></div>
      </article>
    </section>
    <section className={"kids-trial kids-width"} id={"trial"} aria-labelledby={"trial-heading"}>
      <div>
        <h2 id={"trial-heading"}>{t("Help your child use English with confidence")}</h2>
        <p>{t("Meet the Kids tutors and choose who your child would like to try a 25-minute lesson with.")}</p>
        <p className={"kids-preview"}>{t("Preview only. Availability and pricing are illustrative.")}</p>
      </div>
      <Link className={"kids-button"} to={"/kids/tutors"}>{t("Book a session")}</Link>
    </section>
  </main>
  <Footer />
  </div></div>;
}
