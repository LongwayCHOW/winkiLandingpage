import { getPermalink, getBlogPermalink, getAsset } from './utils/permalinks';

export const headerData = {
  links: [
    {
      text: 'Apps',
      links: [
        {
          text: 'Chronicle',
          href: getPermalink('/homes/chronicle'),
        },
        {
          text: 'MeowTalkie',
          href: getPermalink('/homes/meowtalkie'),
        },
        {
          text: 'Photo Swipe Cleaner',
          href: getPermalink('/homes/photo-swipe-cleaner'),
        },
        {
          text: 'Aesthetic Calculator',
          href: getPermalink('/homes/aesthetic-calculator'),
        },
        {
          text: 'Focus One',
          href: getPermalink('/homes/focus-one'),
        },
        {
          text: 'Flip Timer',
          href: getPermalink('/homes/flip-timer'),
        },
        {
          text: 'DeliSeek',
          href: getPermalink('/homes/deliseek'),
        },
        {
          text: 'VocalTrans',
          href: getPermalink('/homes/vocaltrans'),
        },
        {
          text: 'AiTrans',
          href: getPermalink('/homes/aitrans'),
        },
      ],
    },
    {
      text: 'Pages',
      links: [
        {
          text: 'About Winki',
          href: getPermalink('/about'),
        },
        {
          text: 'Contact',
          href: getPermalink('/contact'),
        },
        {
          text: 'Terms',
          href: getPermalink('/terms'),
        },
        {
          text: 'Privacy policy',
          href: getPermalink('/privacy'),
        },
      ],
    },
    {
      text: 'Blog',
      href: getBlogPermalink(),
      links: [],
      // 自定义标记:下拉内容由 Header 动态加载最新 10 篇博客(而非手动编辑)
      linksAutoLatest: true,
    },
    {
      text: 'Price',
      href: getPermalink('/pricing'),
    },
    {
      text: 'All apps',
      href: getPermalink('/allApps'),
    },
    {
      text: 'Free Tools',
      href: getPermalink('/tools/'),
      links: [],
    },
    {
      text: 'TravelChina',
      href: getPermalink('/travel-china'),
    },
  ],
  actions: [{ text: 'Explore Apps', href: `${getPermalink('/')}#apps` }],
};

export const footerData = {
  links: [
    {
      title: 'Product',
      links: [
        { text: 'All apps & downloads', href: getPermalink('/allApps') },
        { text: 'Aesthetic Calculator', href: getPermalink('/homes/aesthetic-calculator') },
        { text: 'Chronicle', href: getPermalink('/homes/chronicle') },
        { text: 'Flip Timer', href: getPermalink('/homes/flip-timer') },
        { text: 'Focus One', href: getPermalink('/homes/focus-one') },
        { text: 'MeowTalkie', href: getPermalink('/homes/meowtalkie') },
        { text: 'Photo Swipe Cleaner', href: getPermalink('/homes/photo-swipe-cleaner') },
        { text: 'DeliSeek', href: getPermalink('/homes/deliseek') },
        { text: 'VocalTrans', href: getPermalink('/homes/vocaltrans') },
        { text: 'AiTrans', href: getPermalink('/homes/aitrans') },
      ],
    },
    {
      title: 'Free tools',
      links: [
        { text: 'Task Starter', href: getPermalink('/tools/task-starter/') },
        { text: 'Pet the Cat', href: getPermalink('/tools/pet-the-cat/') },
      ],
    },
    {
      title: 'Support',
      links: [
        { text: 'About Winki', href: getPermalink('/about') },
        { text: 'Contact', href: getPermalink('/contact') },
        { text: 'Support', href: getPermalink('/support') },
        { text: 'Blog', href: getBlogPermalink() },
      ],
    },
    // {
    //   title: 'Company',
    //   links: [{ text: 'Shop', href: '#' }],
    // },
  ],
  secondaryLinks: [
    { text: 'Terms', href: getPermalink('/terms') },
    { text: 'Privacy Policy', href: getPermalink('/privacy') },
    { text: 'Acceptable Use', href: getPermalink('/acceptable-use') },
  ],
  socialLinks: [
    { ariaLabel: 'RSS', icon: 'tabler:rss', href: getAsset('/rss.xml') },
    // { ariaLabel: 'Instagram', icon: 'tabler:brand-instagram', href: '#' },
    // { ariaLabel: 'Facebook', icon: 'tabler:brand-facebook', href: '#' },
    // { ariaLabel: 'Github', icon: 'tabler:brand-github', href: 'https://github.com/LongwayCHOW/winkiLandingpage' },
  ],
  footNote: `
    © ${new Date().getFullYear()} Winki · Operated by Zhou Longwei , an individual developer based in China · All rights reserved.
  `,
};
