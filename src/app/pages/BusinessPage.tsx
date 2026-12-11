import { useLanguage } from '../i18n/LanguageProvider';
import React from 'react';
import { useTabs } from '../design/useTabs';
import { Link } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

export default function BusinessPage() {
  const { t } = useLanguage();
  const tabs = useTabs(['tab-technology', 'tab-healthcare', 'tab-aviation', 'tab-construction', 'tab-retail']);
  return <div className="tb-design"><div className="business-page">
  <Nav />
  <main className={"business-width"}>
    <section className={"biz-hero"} aria-labelledby={"biz-title"}>
      <div>
        <h1 id={"biz-title"}>{t("English for customer support")}</h1>
        <p className={"biz-lead"}>{t("Train your team to understand the issue, explain the solution and make the next step clear.")}</p>
        <div className={"biz-actions"}><a className={"biz-button"} href={"#team-enquiry"}>{t("Discuss team training")}</a><a className={"biz-button biz-button-secondary"} href={"#practice"}>{t("Explore practice scenarios")}</a></div>
      </div>
      <aside className={"biz-outcomes"} aria-label={t("Training outcomes")}>
        <h2>{t("What your team will practise")}</h2>
        <ul><li>{t("Clarify requests on calls and live chat")}</li><li>{t("Handle complaints with empathy")}</li><li>{t("Write useful follow-ups and handovers")}</li></ul>
      </aside>
    </section>

    <section className={"biz-section"} id={"practice"} aria-labelledby={"programmes"}>
      <h2 id={"programmes"}>{t("Practise the situations your team handles")}</h2>
      <div className={"biz-tabs"} role={"tablist"} aria-label={t("Customer support scenarios")}>
        <button type={"button"} role={"tab"} id={"tab-technology"} aria-controls={"scene-technology"} aria-selected={tabs.selected === "tab-technology"} tabIndex={tabs.selected === "tab-technology" ? 0 : -1} onClick={() => tabs.setSelected("tab-technology")} onKeyDown={tabs.onKeyDown}>{t("Technology")}</button>
        <button type={"button"} role={"tab"} id={"tab-healthcare"} aria-controls={"scene-healthcare"} aria-selected={tabs.selected === "tab-healthcare"} tabIndex={tabs.selected === "tab-healthcare" ? 0 : -1} onClick={() => tabs.setSelected("tab-healthcare")} onKeyDown={tabs.onKeyDown}>{t("Healthcare")}</button>
        <button type={"button"} role={"tab"} id={"tab-aviation"} aria-controls={"scene-aviation"} aria-selected={tabs.selected === "tab-aviation"} tabIndex={tabs.selected === "tab-aviation" ? 0 : -1} onClick={() => tabs.setSelected("tab-aviation")} onKeyDown={tabs.onKeyDown}>{t("Aviation")}</button>
        <button type={"button"} role={"tab"} id={"tab-construction"} aria-controls={"scene-construction"} aria-selected={tabs.selected === "tab-construction"} tabIndex={tabs.selected === "tab-construction" ? 0 : -1} onClick={() => tabs.setSelected("tab-construction")} onKeyDown={tabs.onKeyDown}>{t("Construction")}</button>
        <button type={"button"} role={"tab"} id={"tab-retail"} aria-controls={"scene-retail"} aria-selected={tabs.selected === "tab-retail"} tabIndex={tabs.selected === "tab-retail" ? 0 : -1} onClick={() => tabs.setSelected("tab-retail")} onKeyDown={tabs.onKeyDown}>{t("Retail")}</button>
      </div>
      <article className={"biz-scene"} role={"tabpanel"} id={"scene-technology"} aria-labelledby={"tab-technology"} tabIndex={0} hidden={tabs.selected !== "tab-technology"}>
        <div><h3>{t("Troubleshoot a login issue")}</h3><p>{t("Ask what the customer sees, explain one step at a time and confirm they can sign in.")}</p></div>
        <div className={"biz-dialogue"}>
          <p><strong>{t("Customer")}</strong>{t("I reset my password, but I still can’t sign in.")}</p>
          <p><strong>{t("Support team")}</strong>{t("What message do you see after you enter the new password?")}</p>
        </div>
      </article>
      <article className={"biz-scene"} role={"tabpanel"} id={"scene-healthcare"} aria-labelledby={"tab-healthcare"} tabIndex={0} hidden={tabs.selected !== "tab-healthcare"}>
        <div><h3>{t("Guide a patient through an appointment change")}</h3><p>{t("Confirm the new time and tell the patient where to go and whom to contact.")}</p></div>
        <div className={"biz-dialogue"}>
          <p><strong>{t("Patient")}</strong>{t("My appointment moved. Where do I check in now?")}</p>
          <p><strong>{t("Support team")}</strong>{t("You’re now booked for Tuesday. Please check in at the main reception desk.")}</p>
        </div>
      </article>
      <article className={"biz-scene"} role={"tabpanel"} id={"scene-aviation"} aria-labelledby={"tab-aviation"} tabIndex={0} hidden={tabs.selected !== "tab-aviation"}>
        <div><h3>{t("Help a passenger after a delay")}</h3><p>{t("Acknowledge the concern, check the passenger’s options and explain when they’ll get an update.")}</p></div>
        <div className={"biz-dialogue"}>
          <p><strong>{t("Passenger")}</strong>{t("Will I miss my connection?")}</p>
          <p><strong>{t("Support team")}</strong>{t("I’ll check your connection and let you know what options are available.")}</p>
        </div>
      </article>
      <article className={"biz-scene"} role={"tabpanel"} id={"scene-construction"} aria-labelledby={"tab-construction"} tabIndex={0} hidden={tabs.selected !== "tab-construction"}>
        <div><h3>{t("Respond to a maintenance report")}</h3><p>{t("Clarify the issue, record it accurately and tell the client when they’ll hear back.")}</p></div>
        <div className={"biz-dialogue"}>
          <p><strong>{t("Client")}</strong>{t("Water is coming through the ceiling again.")}</p>
          <p><strong>{t("Support team")}</strong>{t("I’ll flag this for urgent follow-up. Which room is affected?")}</p>
        </div>
      </article>
      <article className={"biz-scene"} role={"tabpanel"} id={"scene-retail"} aria-labelledby={"tab-retail"} tabIndex={0} hidden={tabs.selected !== "tab-retail"}>
        <div><h3>{t("Handle a return request")}</h3><p>{t("Check the order, explain the return policy and confirm what the customer needs to do.")}</p></div>
        <div className={"biz-dialogue"}>
          <p><strong>{t("Customer")}</strong>{t("Can I return this if I’ve opened it?")}</p>
          <p><strong>{t("Support team")}</strong>{t("Let me check the policy for this item. Could you share your order number?")}</p>
        </div>
      </article>
    </section>

    <section className={"biz-section biz-coaching"} aria-labelledby={"coaching"}>
      <h2 id={"coaching"}>{t("How group coaching works")}</h2>
      <ol>
        <li><strong>{t("Set a baseline")}</strong><span>{t("Try a workplace scenario.")}</span></li>
        <li><strong>{t("Practise together")}</strong><span>{t("Role-play and get feedback.")}</span></li>
        <li><strong>{t("Check progress")}</strong><span>{t("Score a similar task for clarity, tone and next steps.")}</span></li>
      </ol>
    </section>

    <section className={"biz-section"} aria-labelledby={"industries"}>
      <h2 id={"industries"}>{t("Industries we train for")}</h2>
      <ul className={"biz-industries"}>
        <li>{t("Technology & SaaS")}</li>
        <li>{t("Healthcare & social care")}</li>
        <li>{t("Aviation & airports")}</li>
        <li>{t("Construction & property")}</li>
        <li>{t("Banking, fintech & insurance")}</li>
        <li>{t("Telecoms & utilities")}</li>
        <li>{t("Retail & e-commerce")}</li>
        <li>{t("Hospitality & tourism")}</li>
        <li>{t("Logistics & delivery")}</li>
        <li>{t("Contact centres & outsourcing")}</li>
        <li>{t("Education & public services")}</li>
      </ul>
    </section>

    <section className={"biz-cta"} id={"team-enquiry"} aria-labelledby={"contact-heading"}>
      <div><h2 id={"contact-heading"}>{t("Let’s talk about your team")}</h2><p>{t("Tell us your industry and one situation you want your team to handle better.")}</p></div>
      <a className={"biz-button"} href={"https://wa.me/message/MUXNECAUEGQRH1"}>{t("Talk to us on WhatsApp")}</a>
    </section>
  </main>
  <Footer />
  </div></div>;
}
