/**
 * Localized page chrome for the application-email guide pages.
 *
 * Page copy that depends on the country or the job lives in the JSON content
 * (`content/cv/application-emails/{job}.json`); this file only owns the fixed
 * labels, buttons and section headings shared by every email guide.
 */
import type { CvLocale } from '@/lib/cv/countries';

export interface EmailUi {
  metaIndexTitle: string;
  metaIndexDescription: string;
  breadcrumbEmails: string;
  indexTitle: string;
  indexIntro: string;
  jobsHeading: string;
  jobsAvailable: string;
  empty: string;
  readGuide: string;
  job: {
    badge: string;
    subjectHeading: string;
    subjectNote: string;
    attachmentsHeading: string;
    attachmentsNote: string;
    followUpHeading: string;
    followUpTiming: string;
    followUpSubject: string;
    followUpBody: string;
    tipsHeading: string;
    faqHeading: string;
    relatedHeading: string;
    letterCta: string;
    organizerCta: string;
    checkerCta: string;
    jobsCta: string;
    otherJobs: string;
    langNotice: string;
    viewIn: string;
  };
  composer: {
    heading: string;
    fieldsHeading: string;
    subjectHeading: string;
    bodyHeading: string;
    previewHeading: string;
    copySubject: string;
    copyEmail: string;
    copied: string;
    copyFailed: string;
    reset: string;
    emailTab: string;
    followUpTab: string;
    editNote: string;
    fillNote: string;
    requiredNote: string;
  };
}

export const EMAIL_UI: Record<CvLocale, EmailUi> = {
  en: {
    metaIndexTitle: 'Job Application Email Templates for {country}',
    metaIndexDescription:
      'Ready-to-send job application emails for teaching, government, banking, NGO, driving, graduate trainee and internship roles in {country}, with subject lines, attachment checklists and follow-up guidance.',
    breadcrumbEmails: 'Application emails',
    indexTitle: 'Job application emails for {country}',
    indexIntro:
      'A job application email is the first thing a recruiter reads. These guides give you a subject line that survives the inbox, a short body that matches local conventions, an attachment checklist and a follow-up email you can send a week later. Pick the role below, fill in your details, copy the result and send it together with your CV. Every guide explains which documents to attach, how to reference the advert and when to follow up without pestering the hiring team.',
    jobsHeading: 'Choose a role',
    jobsAvailable: '{count} email guides available in {language}',
    empty: 'Application email guides for this country are being prepared. Meanwhile, you can browse jobs or write a formal application letter.',
    readGuide: 'Read the guide',
    job: {
      badge: 'Application email',
      subjectHeading: 'Ready-made subject lines',
      subjectNote: 'Copy the line that matches your advert, then replace the placeholders with your own details. Keep the reference number in the subject so the recruiter can find your file.',
      attachmentsHeading: 'Attachment checklist',
      attachmentsNote: 'Attach each file separately and name it clearly, for example “CV_AminaJuma.pdf”. File size and format limits change, so check the official advert or portal instructions before you upload — never assume a limit.',
      followUpHeading: 'When and how to follow up',
      followUpTiming: 'Timing',
      followUpSubject: 'Follow-up subject line',
      followUpBody: 'Follow-up email',
      tipsHeading: 'Tips for this email',
      faqHeading: 'Frequently asked questions',
      relatedHeading: 'Finish your application',
      letterCta: 'Write a formal application letter',
      organizerCta: 'Merge your documents into one PDF',
      checkerCta: 'Check your CV before sending',
      jobsCta: 'Browse daily jobs',
      otherJobs: 'Other application email guides',
      langNotice: 'This guide is shown in {language}.',
      viewIn: 'Read in another language:',
    },
    composer: {
      heading: 'Build your email',
      fieldsHeading: 'Your details',
      subjectHeading: 'Subject line',
      bodyHeading: 'Email body',
      previewHeading: 'Preview and copy',
      copySubject: 'Copy subject',
      copyEmail: 'Copy email',
      copied: 'Copied',
      copyFailed: 'Could not copy. Select the text and copy it manually.',
      reset: 'Reset to the template',
      emailTab: 'Application email',
      followUpTab: 'Follow-up email',
      editNote: 'Edit the preview directly if you want to fine-tune the wording before copying.',
      fillNote: 'Fill in the fields and the preview updates as you type.',
      requiredNote: 'Replace every placeholder with your own details before you send.',
    },
  },
  sw: {
    metaIndexTitle: 'Violezo vya Barua Pepe za Maombi ya Kazi — {country}',
    metaIndexDescription:
      'Barua pepe tayari za maombi ya kazi kwa ualimu, serikali, benki, NGO, udereva, mafunzo ya kazi na internship nchini {country}, pamoja na vichwa, orodha ya nyaraka na miongozo ya kufuatilia.',
    breadcrumbEmails: 'Barua pepe za maombi',
    indexTitle: 'Barua pepe za maombi ya kazi kwa {country}',
    indexIntro:
      'Barua pepe ya maombi ndiyo jambo la kwanza anayelisoma mtangazaji wa kazi. Miongozo hii inakupa kichwa cha mada kinachosomwa kwenye kisanduku, mwili mfupi unaolingana na mazoea ya nchi, orodha ya nyaraka za kuambatisha na barua pepe ya kufuatilia unayoweza kutuma baada ya wiki moja. Chagua nafasi hapa chini, jaza taarifa zako, nakili matokeo na yatumie pamoja na CV yako. Kila mwongozo unaeleza nyaraka gani za kuambatisha, jinsi ya kutaja namba ya tangazo na lini kufuatilia bila kusumbua timu ya kuajiri.',
    jobsHeading: 'Chagua nafasi',
    jobsAvailable: 'Miongozo {count} ya barua pepe inapatikana kwa {language}',
    empty: 'Miongozo ya barua pepe za maombi kwa nchi hii vinaandaliwa. Wakati huo, unaweza kuangalia kazi au kuandika barua rasmi ya maombi.',
    readGuide: 'Soma mwongozo',
    job: {
      badge: 'Barua pepe ya maombi',
      subjectHeading: 'Vichwa vya mada tayari kutumika',
      subjectNote: 'Nakili kichwa kinacholingana na tangazo lako, kisha badilisha maeneo ya kujaza kwa taarifa zako. Weka namba ya tangazo kwenye kichwa ili mtangazaji aweze kupata faili lako.',
      attachmentsHeading: 'Orodha ya nyaraka za kuambatisha',
      attachmentsNote: 'Ambatisha kila faili tofauti na ulipe jina wazi, mfano “CV_AminaJuma.pdf”. Vikomo vya ukubwa na muundo vya faili hubadilika, hivyo angalia tangazo rasmi au maelekezo ya jukwaa kabla ya kupakia — kamwe usidhani kikomo.',
      followUpHeading: 'Lini na jinsi ya kufuatilia',
      followUpTiming: 'Muda',
      followUpSubject: 'Kichwa cha barua ya kufuatilia',
      followUpBody: 'Barua pepe ya kufuatilia',
      tipsHeading: 'Vidokezo kwa barua hii',
      faqHeading: 'Maswali yanayoulizwa mara kwa mara',
      relatedHeading: 'Kamilisha maombi yako',
      letterCta: 'Andika barua rasmi ya maombi',
      organizerCta: 'Panga nyaraka zako katika PDF moja',
      checkerCta: 'Angalia CV yako kabla ya kutuma',
      jobsCta: 'Angalia kazi za kila siku',
      otherJobs: 'Miongozo mingine ya barua pepe za maombi',
      langNotice: 'Mwongozo huu unaonyeshwa kwa {language}.',
      viewIn: 'Soma kwa lugha nyingine:',
    },
    composer: {
      heading: 'Tengeneza barua pepe yako',
      fieldsHeading: 'Taarifa zako',
      subjectHeading: 'Kichwa cha mada',
      bodyHeading: 'Mwili wa barua pepe',
      previewHeading: 'Angalia na nakili',
      copySubject: 'Nakili kichwa',
      copyEmail: 'Nakili barua pepe',
      copied: 'Imenakiliwa',
      copyFailed: 'Imeshindwa kunakili. Chagua maandishi unakili mwenyewe.',
      reset: 'Rudisha kwenye kiolezo',
      emailTab: 'Barua pepe ya maombi',
      followUpTab: 'Barua pepe ya kufuatilia',
      editNote: 'Hariri maoni moja kwa moja kama unataka kurekebisha maneno kabla ya kunakili.',
      fillNote: 'Jaza sehemu na maoni yatabadilika unapoandika.',
      requiredNote: 'Badilisha kila eneo la kujaza kwa taarifa zako kabla ya kutuma.',
    },
  },
  fr: {
    metaIndexTitle: 'Modèles d’e-mail de candidature pour {country}',
    metaIndexDescription:
      'E-mails de candidature prêts à envoyer pour l’enseignement, la fonction publique, la banque, les ONG, la conduite, les jeunes diplômés et les stages en {country}, avec objets, pièces à joindre et relance.',
    breadcrumbEmails: 'E-mails de candidature',
    indexTitle: 'E-mails de candidature pour {country}',
    indexIntro:
      'Un e-mail de candidature est la première chose qu’un recruteur lit. Ces guides vous donnent un objet qui survit dans la boîte de réception, un corps de message court qui suit les usages locaux, une liste de pièces à joindre et un e-mail de relance à envoyer une semaine plus tard. Choisissez un métier ci-dessous, remplissez vos coordonnées, copiez le résultat et envoyez-le avec votre CV. Chaque guide indique quels documents joindre, comment reprendre la référence de l’offre et quand relancer sans harceler l’équipe de recrutement.',
    jobsHeading: 'Choisissez un métier',
    jobsAvailable: '{count} guides e-mail disponibles en {language}',
    empty: 'Les guides d’e-mail de candidature pour ce pays sont en préparation. En attendant, parcourez les offres ou rédigez une lettre de motivation.',
    readGuide: 'Lire le guide',
    job: {
      badge: 'E-mail de candidature',
      subjectHeading: 'Objets prêts à l’emploi',
      subjectNote: 'Copiez l’objet qui correspond à votre offre, puis remplacez les champs par vos propres informations. Gardez la référence de l’offre dans l’objet pour que le recruteur retrouve votre dossier.',
      attachmentsHeading: 'Liste des pièces à joindre',
      attachmentsNote: 'Joignez chaque fichier séparément et nommez-le clairement, par exemple « CV_AminaJuma.pdf ». Les limites de taille et de format changent : vérifiez l’offre officielle ou les instructions du portail avant le dépôt — ne supposez jamais une limite.',
      followUpHeading: 'Quand et comment relancer',
      followUpTiming: 'Délai',
      followUpSubject: 'Objet de la relance',
      followUpBody: 'E-mail de relance',
      tipsHeading: 'Conseils pour cet e-mail',
      faqHeading: 'Questions fréquentes',
      relatedHeading: 'Finalisez votre candidature',
      letterCta: 'Rédiger une lettre de motivation',
      organizerCta: 'Fusionner vos documents en un PDF',
      checkerCta: 'Vérifier votre CV avant l’envoi',
      jobsCta: 'Voir les offres du jour',
      otherJobs: 'Autres guides d’e-mail de candidature',
      langNotice: 'Ce guide est affiché en {language}.',
      viewIn: 'Lire dans une autre langue :',
    },
    composer: {
      heading: 'Construisez votre e-mail',
      fieldsHeading: 'Vos informations',
      subjectHeading: 'Objet',
      bodyHeading: 'Corps du message',
      previewHeading: 'Aperçu et copie',
      copySubject: 'Copier l’objet',
      copyEmail: 'Copier l’e-mail',
      copied: 'Copié',
      copyFailed: 'Impossible de copier. Sélectionnez le texte et copiez-le manuellement.',
      reset: 'Réinitialiser le modèle',
      emailTab: 'E-mail de candidature',
      followUpTab: 'E-mail de relance',
      editNote: 'Modifiez directement l’aperçu pour peaufiner la formulation avant de copier.',
      fillNote: 'Remplissez les champs : l’aperçu se met à jour pendant la saisie.',
      requiredNote: 'Remplacez chaque champ par vos propres informations avant l’envoi.',
    },
  },
};

export function emailUi(locale: CvLocale): EmailUi {
  return EMAIL_UI[locale];
}

export function fillCopy(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}
