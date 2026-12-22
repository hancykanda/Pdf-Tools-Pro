import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LetterPageView from '@/components/cv/letters/LetterPageView';
import { countriesWithContent, getLetterPageData, letterMetadata } from '@/lib/cv-letters/page';

export async function generateStaticParams() {
  return (await countriesWithContent('application')).map((country) => ({ country }));
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { country } = await params;
  return letterMetadata('application', country, await searchParams);
}

export default async function ApplicationLetterPage({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { country } = await params;
  const data = await getLetterPageData('application', country, await searchParams);
  if (!data) notFound();
  return <LetterPageView kind="application" {...data} />;
}
