// Licenses an admin can choose for a paper. `url` is where visitors can read the license terms.
export interface LicenseOption {
  value: string;
  label: string;
  url?: string;
  hint: string;
}

export const LICENSE_OPTIONS: LicenseOption[] = [
  { value: 'CC BY 4.0', label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/', hint: 'Republish with credit.' },
  { value: 'CC BY-SA 4.0', label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/', hint: 'Republish with credit; share alike.' },
  { value: 'CC BY-NC 4.0', label: 'CC BY-NC 4.0', url: 'https://creativecommons.org/licenses/by-nc/4.0/', hint: 'Non-commercial use with credit.' },
  { value: 'CC BY-NC-SA 4.0', label: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/', hint: 'Non-commercial, credit, share alike.' },
  { value: 'CC BY-ND 4.0', label: 'CC BY-ND 4.0', url: 'https://creativecommons.org/licenses/by-nd/4.0/', hint: 'Unchanged copies only, with credit.' },
  { value: 'CC BY-NC-ND 4.0', label: 'CC BY-NC-ND 4.0', url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/', hint: 'Non-commercial, unchanged, with credit.' },
  { value: 'CC0 1.0', label: 'CC0 1.0 (Public domain)', url: 'https://creativecommons.org/publicdomain/zero/1.0/', hint: 'No conditions.' },
  { value: 'Open Government Licence – Ontario', label: 'Open Government Licence – Ontario', url: 'https://www.ontario.ca/page/open-government-licence-ontario', hint: 'Ontario government publications.' },
  { value: 'Open Government Licence – Canada', label: 'Open Government Licence – Canada', url: 'https://open.canada.ca/en/open-government-licence-canada', hint: 'Federal government publications.' },
  { value: 'Published with author permission', label: 'Published with author permission', hint: 'Author granted OERC permission; they keep copyright.' },
];

export const getLicense = (value?: string): LicenseOption | undefined =>
  value ? LICENSE_OPTIONS.find(l => l.value === value) ?? { value, label: value, hint: '' } : undefined;
