// DRAFT legal pages. Written as a starting point, NOT legal advice: have a
// lawyer review them for Thailand (PDPA), Indonesia (PDP Law), the UK/EU (GDPR)
// and any other launch market before going live. Placeholders are in [brackets].

import { APP_NAME, COMPANY_NAME, SUPPORT_EMAIL } from '@/lib/brand';

export type LegalDoc = 'privacy' | 'terms' | 'guidelines';

export type Section = { h: string; p: string[] };

export const LEGAL: Record<LegalDoc, { title: string; updated: string; sections: Section[] }> = {
  privacy: {
    title: 'Privacy policy',
    updated: 'Draft, December 2026',
    sections: [
      { h: 'Who we are', p: [`${APP_NAME} is run by ${COMPANY_NAME}. If you have any questions about your data, email ${SUPPORT_EMAIL}.`] },
      {
        h: 'What we collect',
        p: [
          'Account details: your email address (and phone number if you sign in with it).',
          'Profile: your name, birthday, gender, who you want to meet, photos, bio, padel level, home clubs, availability, travel dates and Instagram handle if you add it.',
          'Location: your location while you use the app, to work out which island you are on and how far away other players are.',
          'Activity: likes, passes, matches, messages, game invites, bookings you confirm and game results.',
          'Verification: if you verify, our partner Persona checks your selfie and ID. We only receive the outcome (passed or not) and the date. We never receive or store your ID or selfie.',
          'Safety: reports and blocks you make, and reports made about you.',
        ],
      },
      {
        h: 'What other people can see',
        p: [
          'Other players see your first name, age, photos, bio, padel level, home clubs, availability, travel dates, verification badges and roughly how far away you are, in whole miles.',
          'They never see your birthday, exact location, email or phone number. Your Instagram is only shown to people you match with.',
        ],
      },
      {
        h: 'How we use it',
        p: [
          'To run the app: show you players nearby, create matches, deliver messages, suggest games and keep levels fair.',
          'To keep people safe: verification, reviewing reports, and removing people who break our rules.',
          'To send you notifications you can turn off at any time.',
          'We do not sell your data, and we do not use it for advertising.',
        ],
      },
      {
        h: 'Who we share it with',
        p: [
          'Service providers that help us run the app, under contract: Supabase (database and storage), Expo (app delivery and notifications), Persona (verification) and our email provider.',
          'The authorities, only where the law requires it or someone is at risk of harm.',
        ],
      },
      {
        h: 'How long we keep it',
        p: [
          'Until you delete your account. When you delete it, your profile, photos, matches, messages and game history are removed. We may keep limited records of reports and bans to stop banned people coming back, and where the law requires it.',
        ],
      },
      {
        h: 'Your rights',
        p: [
          'You can see and edit your profile in the app, and delete your account at any time in Profile, Settings.',
          `Depending on where you live, you may also have the right to a copy of your data, to correct it, to object to how we use it, or to complain to your data protection authority. Email ${SUPPORT_EMAIL} and we will help.`,
        ],
      },
      { h: '18+ only', p: [`${APP_NAME} is only for adults. We block anyone under 18 and remove accounts we believe belong to someone under 18.`] },
      { h: 'Changes', p: ['If we change this policy in a way that matters, we will tell you in the app.'] },
    ],
  },
  terms: {
    title: 'Terms of use',
    updated: 'Draft, December 2026',
    sections: [
      { h: 'The deal', p: [`By using ${APP_NAME} you agree to these terms and our community guidelines. If you do not agree, please do not use the app.`] },
      { h: 'Who can use it', p: ['You must be at least 18, able to agree to these terms, and not banned from the app before. One account per person.'] },
      {
        h: 'Your account and content',
        p: [
          'Keep your details accurate and your login private. You are responsible for what you post and send.',
          'You own your photos and words. You give us permission to show them in the app to run the service, and this ends when you delete them or your account.',
        ],
      },
      {
        h: 'Meeting people',
        p: [
          'We help you meet other players, but we cannot check everyone. Verification reduces risk but does not remove it.',
          'Meet in public, at the club, tell a friend where you are going, and use the report button if anything feels wrong. Your safety is your responsibility and ours to support.',
        ],
      },
      {
        h: 'Court bookings',
        p: [
          'When you book a court, you book directly with the club through its own website, WhatsApp or phone. That booking, its price and its rules are between you and the club. We are not part of it and do not take payment for it.',
        ],
      },
      { h: 'Levels and results', p: ['Levels are worked out from confirmed results. Please report results honestly. We may reset levels or remove results that look false.'] },
      {
        h: 'Ending things',
        p: [
          'You can delete your account at any time. We can suspend or remove accounts that break these terms or our guidelines, or put others at risk.',
        ],
      },
      {
        h: 'Our responsibility',
        p: [
          'We provide the app as it is. As far as the law allows, we are not responsible for what users do, on or off the app, or for losses that come from using it. Nothing here limits rights you have by law.',
        ],
      },
      { h: 'Law', p: ['These terms are governed by the laws of [country]. Contact us first at ' + SUPPORT_EMAIL + ' if there is a problem; most things can be sorted quickly.'] },
    ],
  },
  guidelines: {
    title: 'Community guidelines',
    updated: 'Draft, December 2026',
    sections: [
      { h: 'Be real', p: ['Use your own name and recent photos of you. No fake profiles, no pretending to be someone else, no group photos as your main picture.'] },
      { h: 'Be respectful', p: ['No harassment, bullying, hate, threats or pressure. No means no, in chat and on court.'] },
      { h: 'Keep it clean', p: ['No nudity or sexual content in photos. No violent or shocking images.'] },
      { h: 'No selling or scams', p: ['No advertising, asking for money, crypto, investment pitches or links to other paid services.'] },
      { h: 'Adults only', p: ['Everyone here must be 18 or over. Report anyone you think is younger.'] },
      { h: 'Play fair', p: ['Turn up to games you accept, or cancel early. Report results honestly.'] },
      { h: 'Stay safe', p: ['Meet at the club or in public. Tell a friend your plans. Do not share money or private details with someone you have just met.'] },
      { h: 'Report, block, move on', p: ['If something is wrong, report it from the chat or profile menu. Reports are private. Breaking these rules can get you banned.'] },
    ],
  },
};
