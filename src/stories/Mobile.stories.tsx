import type { Meta } from '@storybook/react';
import { Button, DetailPage, FormPage, Row, Section } from '../mobile';
import { Input } from '../components/base/input';

const meta: Meta = { title: 'Mobile/Pages', parameters: { layout: 'fullscreen' } };
export default meta;

export const Buttons = () => (
  <div className="max-w-sm space-y-3 p-4">
    <Button block>Primary action</Button>
    <Button block variant="outline">Secondary</Button>
    <Button block variant="destructive">Delete</Button>
    <Button block loading loadingText="Saving...">Save</Button>
  </div>
);

export const Detail = () => (
  <DetailPage title="Asha Rao" onBack={() => {}}>
    <Section title="Details">
      <Row label="Phone" value="98765 43210" href="tel:9876543210" />
      <Row label="Joined" value="2026-12-01" />
    </Section>
  </DetailPage>
);

export const Form = () => (
  <FormPage title="Add member" onClose={() => {}} onSubmit={(e) => e.preventDefault()}>
    <Section title="Member">
      <Input placeholder="Name" />
      <Input placeholder="Phone" />
    </Section>
  </FormPage>
);
