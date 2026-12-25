import { riskText } from './riskText';
import { raidAssessment } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { content, t } from '../i18n';
import { ThreatPanel } from './ThreatPanel';

/** This planet's standing against Breakers. In the Shipyard, where defences are built. */
export function DefenceStatus() {
  const { state, planet } = useGame();
  const assessment = raidAssessment(state, planet, content);
  if (!assessment) return <p className="hint">{t('threat.locked')}</p>;
  const threat = assessment.exact;
  if (!threat)
    return (
      <section className="threat-panel">
        <h2 className="section-title">{t('overview.threat')}</h2>
        <p className={assessment.warning ? 'threat-state warning' : 'threat-state'}>
          {riskText(assessment)}
        </p>
        <p className="hint">
          {t(assessment.defence === null ? 'threat.stockNote' : 'threat.estimateNote')}
        </p>
      </section>
    );
  return (
    <ThreatPanel
      title={t('overview.threat')}
      state={t(`threat.state.${threat.state}`)}
      warn={threat.state === 'exposed'}
      bars={
        threat.state === 'early'
          ? []
          : [
              {
                label: t('threat.bar.defence', { percent: threat.defencePercent }),
                percent: threat.defencePercent,
                goodAbove: true,
              },
              {
                label: t('threat.bar.stock', { percent: threat.stockPercent }),
                percent: threat.stockPercent,
                goodAbove: false,
              },
            ]
      }
      wayOut={threat.state === 'exposed' ? t('threat.wayOut.raid') : null}
      rows={[
        { label: t('overview.defenceValue'), value: threat.defenceValue },
        { label: t('overview.deterrence'), value: threat.deterrenceLine },
        { label: t('overview.unprotected'), value: threat.unprotectedValue },
        { label: t('threat.row.stockLine'), value: threat.stockLine },
      ]}
    />
  );
}
