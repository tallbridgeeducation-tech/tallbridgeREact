export type SignupRole = 'learner' | 'tutor';
export const PRIVACY_VERSION = 'onboarding-2026-12-16-notifications';
export const DOCUMENT_LIMIT = 5 * 1024 * 1024;
export const CERTIFICATE_TYPES = ['TEFL', 'TESOL', 'CELTA', 'DELTA', 'TOEFL', 'IELTS', 'Bachelor’s degree', 'Master’s degree', 'Doctoral degree', 'Teaching licence', 'Other qualification'] as const;
export const ID_TYPES = ['Passport', 'National identity card', 'Driver’s licence', 'Residence permit', 'Other government-issued ID'] as const;
export const COUNTRY_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
export type Certificate = { id: string; type: string; file: File | null };
export type OnboardingDetails = {
  role: SignupRole; contactName: string; email: string; phone: string; country: string;
  registeringFor: 'self' | 'child'; learnerName: string; learnerAge: string;
  guardianConsent: boolean; privacyAccepted: boolean; adultApplicant: boolean; identityType: string;
  introductionVideoUrl: string; videoIsPublic: boolean;
};
export type ApplicationFiles = { cv: File | null; identity: File | null; certificates: Certificate[] };
export const emptyDetails = (role: SignupRole): OnboardingDetails => ({
  role, contactName: '', email: '', phone: '', country: '', registeringFor: 'self',
  learnerName: '', learnerAge: '', guardianConsent: false, privacyAccepted: false,
  adultApplicant: false, identityType: '', introductionVideoUrl: '', videoIsPublic: false,
});
export const emptyFiles = (): ApplicationFiles => ({ cv: null, identity: null, certificates: [] });
export function publicVideoUrl(input: string): string | null {
  const value = input.trim();
  if (!value || value.length > 2048 || /[\s<>\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !/^([a-z\d]([a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(url.hostname)) return null;
    return url.href.length <= 2048 ? url.href : null;
  } catch { return null; }
}
export function validateDetails(data: OnboardingDetails): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.contactName.trim() || data.contactName.trim().length > 120) errors.contactName = 'Enter the account holder’s full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 254) errors.email = 'Please enter a valid email address.';
  if (!/^\+[1-9]\d{6,14}$/.test(data.phone.replace(/[\s()-]/g, ''))) errors.phone = 'Enter a valid phone number for the selected calling code.';
  if (!COUNTRY_CODES.includes(data.country)) errors.country = 'Choose your country of residence.';
  if (!data.privacyAccepted) errors.privacyAccepted = 'Read and acknowledge the privacy notice.';
  if (data.role === 'learner') {
    if (!data.learnerName.trim() || data.learnerName.trim().length > 120) errors.learnerName = 'Enter the learner’s full name.';
    const age = Number(data.learnerAge);
    if (!/^\d{1,3}$/.test(data.learnerAge) || !Number.isInteger(age) || age < 1 || age > 120) errors.learnerAge = 'Enter an age between 1 and 120.';
    if (age < 18 && data.registeringFor !== 'child') errors.registeringFor = 'A parent or legal guardian must register a learner under 18.';
    if (data.registeringFor === 'self' && data.contactName.trim() !== data.learnerName.trim()) errors.contactName = 'Use the learner’s name when registering yourself.';
    if (data.registeringFor === 'child' && !data.guardianConsent) errors.guardianConsent = 'Confirm that you are the parent or legal guardian and give permission.';
  } else {
    if (!data.adultApplicant) errors.adultApplicant = 'Confirm that you are at least 18 years old.';
    if (!(ID_TYPES as readonly string[]).includes(data.identityType)) errors.identityType = 'Choose one type of identification.';
    if (!publicVideoUrl(data.introductionVideoUrl)) errors.introductionVideoUrl = 'Enter a valid public HTTPS link to your introduction video.';
    if (!data.videoIsPublic) errors.videoIsPublic = 'Confirm that your video is Public and can be watched without signing in.';
  }
  return errors;
}
export function fileError(file: File | null, kind: 'cv' | 'document'): string | null {
  if (!file) return 'Choose a file.';
  if (!file.size) return 'The file is empty. Choose another file.';
  if (file.size > DOCUMENT_LIMIT) return 'Use a document smaller than 5 MB.';
  const allowed = kind === 'cv' ? ['application/pdf'] : ['application/pdf', 'image/jpeg', 'image/png'];
  const extension = file.name.split('.').pop()?.toLowerCase();
  const extensions: Record<string, string[]> = { 'application/pdf': ['pdf'], 'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'] };
  if (!allowed.includes(file.type) || !extensions[file.type]?.includes(extension || '')) return kind === 'cv' ? 'Upload your resume as a PDF.' : 'Choose a PDF, JPG or PNG document.';
  return null;
}
export function validateFiles(files: ApplicationFiles): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const key of ['cv', 'identity'] as const) {
    const error = fileError(files[key], key === 'cv' ? 'cv' : 'document');
    if (error) errors[key] = error;
  }
  if (files.certificates.length > 3) errors.certificates = 'You can add up to three certificates.';
  for (const item of files.certificates) {
    if (!(CERTIFICATE_TYPES as readonly string[]).includes(item.type)) errors[`certificate-${item.id}`] = 'Choose a qualification type.';
    else { const error = fileError(item.file, 'document'); if (error) errors[`certificate-${item.id}`] = error; }
  }
  return errors;
}
