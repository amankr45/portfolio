import { test } from 'vitest';
import assert from 'node:assert/strict';
import { API_BASE_URL } from '../api/client.js';
import {
  adaptPortfolioResponse,
  resolveSafeAssetUrl,
  shouldRenderCardImage,
  sortFeaturedItems,
} from './portfolioAdapter.js';

const expectedBase = API_BASE_URL.replace(/\/$/, '');

test('resolveSafeAssetUrl resolves relative /uploads/ paths against API_BASE_URL', () => {
  assert.equal(
    resolveSafeAssetUrl('/uploads/logos/acme.png'),
    `${expectedBase}/uploads/logos/acme.png`
  );
  assert.equal(
    resolveSafeAssetUrl('  /uploads/certificates/aws-badge.webp  '),
    `${expectedBase}/uploads/certificates/aws-badge.webp`
  );
});

test('resolveSafeAssetUrl preserves valid http:// and https:// URLs', () => {
  assert.equal(
    resolveSafeAssetUrl('https://cdn.example.com/images/logo.png'),
    'https://cdn.example.com/images/logo.png'
  );
  assert.equal(
    resolveSafeAssetUrl('  http://localhost:8000/uploads/cert.jpg  '),
    'http://localhost:8000/uploads/cert.jpg'
  );
});

test('resolveSafeAssetUrl rejects unsafe schemes, traversal, and malformed values', () => {
  const invalidInputs = [
    null,
    undefined,
    '',
    '   ',
    '#',
    123,
    {},
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:image/svg+xml,<svg onload=alert(1)>',
    'data:image/png;base64,iVBORw0KGgo=',
    'vbscript:msgbox(1)',
    'ftp://files.example.com/logo.png',
    '//evil.example.com/logo.png',
    '/uploads/',
    '/uploads/../secrets.txt',
    '/static/not-uploads.png',
    'not a valid url',
    'http://',
  ];

  for (const value of invalidInputs) {
    assert.equal(resolveSafeAssetUrl(value), null, `Expected null for input: ${String(value)}`);
  }
});

test('adaptPortfolioResponse routes media URLs through resolveSafeAssetUrl across all 4 collections', () => {
  const adapted = adaptPortfolioResponse({
    personal_info: {
      id: 1,
      name: 'Aman Kumar',
      tagline: 'Developer',
      hero_title: 'Build,Ship',
      hero_description: 'Desc',
      email: 'aman@example.com',
      github: 'https://github.com/amankr45',
      linkedin: 'https://linkedin.com/in/amankr45',
      location: 'India',
      resume_url: '/uploads/resumes/cv.pdf',
      status: 'OPEN_TO_WORK',
    },
    projects: [],
    skills: [],
    experiences: [
      {
        id: 1,
        company_name: 'Acme Corp',
        position: 'Software Engineer',
        start_date: '2025-01-01',
        currently_working: true,
        company_logo: '/uploads/logos/acme.png',
        display_order: 1,
      },
      {
        id: 2,
        company_name: 'Unsafe Co',
        position: 'Intern',
        start_date: '2024-01-01',
        company_logo: 'javascript:alert(1)',
        display_order: 2,
      },
    ],
    educations: [
      {
        id: 10,
        institution_name: 'NIST University',
        degree: 'B.Tech',
        field_of_study: 'CSE',
        start_date: '2023-08-01',
        institution_logo: 'https://cdn.example.com/nist.png',
        display_order: 0,
      },
      {
        id: 11,
        institution_name: 'Bad Data School',
        degree: 'Diploma',
        start_date: '2021-08-01',
        institution_logo: 'data:text/html,<h1>x</h1>',
        display_order: 1,
      },
    ],
    certificates: [
      {
        id: 20,
        title: 'AWS Cloud Practitioner',
        issuer: 'AWS',
        issue_date: '2025-03-01',
        image_url: '/uploads/certs/aws.png',
        featured: true,
        display_order: 2,
      },
      {
        id: 21,
        title: 'Bad Cert',
        issuer: 'Unknown',
        issue_date: '2024-03-01',
        image_url: 'javascript:void(0)',
        featured: false,
        display_order: 0,
      },
    ],
    achievements: [
      {
        id: 30,
        title: 'Hackathon Winner',
        description: 'Won 1st place at national hackathon',
        issuer: 'DevPost',
        achievement_date: '2025-06-15',
        image_url: '/uploads/achievements/trophy.png',
        featured: true,
        display_order: 3,
      },
      {
        id: 31,
        title: 'Unsafe Achievement',
        description: 'Should reject data URI',
        issuer: 'Org',
        achievement_date: '2024-02-01',
        image_url: 'data:image/png;base64,AAAA',
        featured: false,
        display_order: 1,
      },
    ],
  });

  assert.equal(adapted.experiencesData[0].companyLogo, `${expectedBase}/uploads/logos/acme.png`);
  assert.equal(adapted.experiencesData[1].companyLogo, null);

  assert.equal(adapted.educationsData[0].institutionLogo, 'https://cdn.example.com/nist.png');
  assert.equal(adapted.educationsData[1].institutionLogo, null);

  assert.equal(adapted.certificatesData[0].imageUrl, `${expectedBase}/uploads/certs/aws.png`);
  assert.equal(adapted.certificatesData[0].featured, true);
  assert.equal(adapted.certificatesData[1].imageUrl, null);
  assert.equal(adapted.certificatesData[1].featured, false);

  assert.equal(adapted.achievementsData[0].image, `${expectedBase}/uploads/achievements/trophy.png`);
  assert.equal(adapted.achievementsData[0].featured, true);
  assert.equal(adapted.achievementsData[0].displayOrder, 3);
  assert.equal(adapted.achievementsData[1].image, null);
  assert.equal(adapted.achievementsData[1].featured, false);
  assert.equal(adapted.achievementsData[1].displayOrder, 1);
});

test('adaptPortfolioResponse(null) returns safe offline fallback arrays', () => {
  const fallback = adaptPortfolioResponse(null);
  assert.ok(Array.isArray(fallback.achievementsData) && fallback.achievementsData.length > 0);
  assert.deepEqual(fallback.experiencesData, []);
  assert.deepEqual(fallback.educationsData, []);
  assert.deepEqual(fallback.certificatesData, []);
});

test('sortFeaturedItems orders featured entries first while preserving displayOrder within each group', () => {
  const items = [
    { id: 'c1', featured: false, displayOrder: 0 },
    { id: 'c2', featured: true, displayOrder: 5 },
    { id: 'c3', featured: false, displayOrder: 2 },
    { id: 'c4', featured: true, displayOrder: 1 },
    { id: 'c5', featured: true, displayOrder: 1 },
    { id: 'c6', featured: false, displayOrder: 1 },
  ];

  const snapshot = items.map((item) => item.id);
  const sorted = sortFeaturedItems(items);

  // Featured first (displayOrder 1, 1, 5), then non-featured (displayOrder 0, 1, 2)
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['c4', 'c5', 'c2', 'c1', 'c6', 'c3']
  );

  // Does not mutate original array
  assert.deepEqual(
    items.map((item) => item.id),
    snapshot
  );
});

test('sortFeaturedItems handles missing displayOrder and non-array inputs safely', () => {
  assert.deepEqual(sortFeaturedItems(null), []);
  assert.deepEqual(sortFeaturedItems(undefined), []);

  const mockItems = [
    { id: 1, title: 'A' },
    { id: 2, title: 'B', featured: true },
    { id: 3, title: 'C' },
  ];
  assert.deepEqual(
    sortFeaturedItems(mockItems).map((item) => item.id),
    [2, 1, 3]
  );
});

test('shouldRenderCardImage falls back for missing or failed images and recovers on a new URL', () => {
  assert.equal(shouldRenderCardImage(null), false);
  assert.equal(shouldRenderCardImage(undefined), false);
  assert.equal(shouldRenderCardImage(''), false);
  assert.equal(shouldRenderCardImage('   '), false);

  const validUrl = 'https://cdn.example.com/logo.png';
  assert.equal(shouldRenderCardImage(validUrl, null), true);
  // Once that specific URL fails to load, hide image / render fallback
  assert.equal(shouldRenderCardImage(validUrl, validUrl), false);
  // If the item later updates to a different URL, allow rendering again
  assert.equal(shouldRenderCardImage('https://cdn.example.com/logo-v2.png', validUrl), true);
});
