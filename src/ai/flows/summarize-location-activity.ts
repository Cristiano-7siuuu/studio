'use server';
/**
 * @fileOverview This file provides an AI flow to summarize a user's location activity.
 *
 * - summarizeLocationActivity - A function that processes geolocation data to identify frequently visited places and activity patterns.
 * - SummarizeLocationActivityInput - The input type for the summarizeLocationActivity function.
 * - SummarizeLocationActivityOutput - The return type for the summarizeLocationActivity function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GeolocationDataPointSchema = z.object({
  latitude: z.number().describe('The latitude coordinate.'),
  longitude: z.number().describe('The longitude coordinate.'),
  timestamp: z.string().describe('The timestamp of the geolocation record in ISO 8601 format.'),
  accuracy: z.number().describe('The accuracy of the geolocation in meters.'),
});

const SummarizeLocationActivityInputSchema = z.object({
  geolocationData: z.array(GeolocationDataPointSchema).describe('An array of geolocation data points over time.'),
});
export type SummarizeLocationActivityInput = z.infer<typeof SummarizeLocationActivityInputSchema>;

const SummarizeLocationActivityOutputSchema = z.string().describe('A summarized report of frequently visited places and activity patterns.');
export type SummarizeLocationActivityOutput = z.infer<typeof SummarizeLocationActivityOutputSchema>;

export async function summarizeLocationActivity(input: SummarizeLocationActivityInput): Promise<SummarizeLocationActivityOutput> {
  return summarizeLocationActivityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeLocationActivityPrompt',
  input: { schema: SummarizeLocationActivityInputSchema },
  output: { schema: SummarizeLocationActivityOutputSchema },
  prompt: `You are an expert in analyzing geolocation data to identify patterns and frequently visited places.
Given a series of geolocation data points, provide a concise summary of the user's activity patterns and frequently visited locations.

For each identified frequently visited location, describe it and estimate the approximate duration of stay if possible.
Focus on identifying significant locations (e.g., potential home, work, common hangouts) and general routines or movement patterns.

Geolocation Data:
{{#each geolocationData}}
  - Lat: {{{latitude}}}, Lng: {{{longitude}}}, Accuracy: {{{accuracy}}}m, Time: {{{timestamp}}}
{{/each}}`,
});

const summarizeLocationActivityFlow = ai.defineFlow(
  {
    name: 'summarizeLocationActivityFlow',
    inputSchema: SummarizeLocationActivityInputSchema,
    outputSchema: SummarizeLocationActivityOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
