import { useLanguage } from '../i18n/LanguageProvider';
import { Link } from 'react-router';

export default function Brand() {
  const { t } = useLanguage();
  return <Link className="brand" to="/" aria-label={t("Tall Bridge Education home")}>
    <img src="/media/tall-bridge-logo.webp" width="38" height="48" alt="" />
    <span>{t("Tall Bridge ")}<small>{t("EDUCATION")}</small></span>
  </Link>;
}
