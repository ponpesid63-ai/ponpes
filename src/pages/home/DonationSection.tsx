import { Copy, HandHeart, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { HOME_SECTIONS } from '@/app/routes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CONTACT, DONATION } from '@/data/site';
import { whatsAppLink } from '@/lib/whatsapp';

function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <Button variant="ghost" size="sm" icon={Copy} onClick={copy} aria-label={`Salin nomor ${value}`}>
      {copied ? 'Tersalin' : 'Salin'}
    </Button>
  );
}

export function DonationSection() {
  const hasChannels = DONATION.channels.length > 0;
  return (
    <section id={HOME_SECTIONS.donation} className="section section--donate" aria-labelledby="donasi-title">
      <div className="container donate">
        <div className="donate__intro">
          <p className="eyebrow eyebrow--gold">{DONATION.label}</p>
          <h2 id="donasi-title">{DONATION.headline}</h2>
          <p className="lead">{DONATION.lead}</p>
          <ul className="donate__causes">
            {DONATION.causes.map((cause) => (
              <li key={cause.title}>
                <strong>{cause.title}</strong>
                <span>{cause.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="donate__card">
          <HandHeart size={32} aria-hidden="true" />
          <h3>Salurkan donasi</h3>
          {hasChannels ? (
            <ul className="donate__channels">
              {DONATION.channels.map((channel) => (
                <li key={channel.accountNumber}>
                  <div>
                    <p className="donate__bank">{channel.name}</p>
                    <p className="donate__number">{channel.accountNumber}</p>
                    <p className="donate__holder">a.n. {channel.accountName}</p>
                  </div>
                  <CopyNumber value={channel.accountNumber} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="donate__pending">
              Nomor rekening resmi disampaikan langsung oleh admin agar donasi sampai ke pengurus yang tepat.
            </p>
          )}
          {DONATION.qrisUrl && <img className="donate__qris" src={DONATION.qrisUrl} alt="Kode QRIS donasi" width={200} height={200} />}
          <ButtonLink
            href={whatsAppLink(CONTACT.whatsappId, DONATION.whatsappMessage)}
            variant="gold"
            size="lg"
            icon={MessageCircle}
            block
          >
            {hasChannels ? 'Konfirmasi donasi' : 'Minta info rekening'}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
