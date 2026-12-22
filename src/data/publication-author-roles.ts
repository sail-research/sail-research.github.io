import roleData from './publication-author-roles.json';

export const displayAuthor = (author: string) => author.replace(/^(?:(?:prof(?:essor)?|dr)\.?\s+)+/i, '').trim();
export const normalizedAuthor = (author: string) => displayAuthor(author).normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).sort().join(' ');

export function isSailMember(author: string, members: string[] = roleData.sailMembers) {
  const name = normalizedAuthor(author);
  return Boolean(name) && members.filter((member) => normalizedAuthor(member) === name).length === 1;
}

export function isCorrespondingAuthor(title: string, author: string) {
  const authors = (roleData.correspondingAuthors as Record<string, string[]>)[title] || [];
  return authors.some((name) => normalizedAuthor(name) === normalizedAuthor(author));
}
