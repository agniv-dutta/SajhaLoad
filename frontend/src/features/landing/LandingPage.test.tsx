import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from './LandingPage';

const renderLanding = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>
  );

describe('Public landing page', () => {
  it('explains SajhaLoad in the first viewport', () => {
    renderLanding();
    expect(
      screen.getByRole('heading', { level: 1, name: /more produce moving/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/fewer journeys wasted/i)).toBeInTheDocument();
    expect(
      screen.getByText(/brings compatible shipment requests together/i)
    ).toBeInTheDocument();
  });

  it('wires the primary CTA to the real coordinator overview', () => {
    renderLanding();
    const primaryCtas = screen.getAllByRole('link', { name: /try the live demo/i });
    expect(primaryCtas.length).toBeGreaterThan(0);
    for (const cta of primaryCtas) {
      expect(cta).toHaveAttribute('href', '/overview');
    }
    // Navigation + coordinator card "Open demo" both go to the overview
    for (const demoLink of screen.getAllByRole('link', { name: /^open demo$/i })) {
      expect(demoLink).toHaveAttribute('href', '/overview');
    }
  });

  it('wires farmer and transporter CTAs to real creation journeys', () => {
    renderLanding();
    expect(screen.getAllByRole('link', { name: /i have a load/i })[0]).toHaveAttribute(
      'href',
      '/shipments?action=new'
    );
    expect(screen.getAllByRole('link', { name: /i have a vehicle/i })[0]).toHaveAttribute(
      'href',
      '/vehicles?action=new'
    );
    expect(screen.getByRole('link', { name: /add a load/i })).toHaveAttribute(
      'href',
      '/shipments?action=new'
    );
    expect(screen.getByRole('link', { name: /list a vehicle/i })).toHaveAttribute(
      'href',
      '/vehicles?action=new'
    );
    for (const demoLink of screen.getAllByRole('link', { name: /^open demo$/i })) {
      expect(demoLink).toHaveAttribute('href', '/overview');
    }
  });

  it('provides an accessible "See how it works" section anchor', () => {
    renderLanding();
    const anchor = screen.getAllByRole('link', { name: /see how it works/i })[0];
    expect(anchor).toHaveAttribute('href', '#how-it-works');
    expect(screen.getByRole('region', { name: /from separate requests/i })).toHaveAttribute(
      'id',
      'how-it-works'
    );
  });

  it('labels the route illustration as illustrative and discloses the prototype', () => {
    const { container } = renderLanding();
    expect(screen.getByText('ILLUSTRATIVE')).toBeInTheDocument();
    expect(
      screen.getByText(/sajhaload is a prototype\. demo records and benchmark outputs are synthetic/i)
    ).toBeInTheDocument();
    // Illustration has an accessible description
    expect(
      container.querySelector('[role="img"][aria-label*="Illustrative route map"]')
    ).toBeInTheDocument();
  });

  it('does not render unsourced statistics or fake testimonials', () => {
    const { container } = renderLanding();
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/\d+% (of|more|less)/i);
    expect(text).not.toMatch(/testimonial|trusted by|partnered with/i);
  });

  it('links to the return-loads journey', () => {
    renderLanding();
    expect(screen.getByRole('link', { name: /explore return loads/i })).toHaveAttribute(
      'href',
      '/return-loads'
    );
  });
});
