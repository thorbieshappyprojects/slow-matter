import { exposureView, lineWordKnown, planetThreat, vigilView } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatDuration } from '../format';
import { content, t } from '../i18n';
import { ThreatPanel } from './ThreatPanel';

const shareOf = (n: number, of: number) => (of > 0 ? Math.floor((n * 100) / of) : 0);

/** This planet's standing against the Chairs, breakers and the Vigil. In the Cradle Hall, where defences are built. */
export function DefenceStatus() {
  const { state, planet } = useGame();
  const exposure = exposureView(state, planet, content);
  // Shown once the Standard record is held (CAMPAIGN.md section 5).
  const vigil = vigilView(state, planet, content);
  // The line is named after what it answers only once the crews have a word for it (QUESTIONS 123).
  const early = lineWordKnown(state) ? '' : 'Early';
  const threat = planetThreat(state, planet, content);
  return (
    <>
      {exposure && (
        <ThreatPanel
          title={t('overview.exposure')}
          state={
            exposure.exposedFor === null
              ? t('overview.notExposed')
              : exposure.exposed
                ? t('overview.exposedNow')
                : t('overview.exposedFor', {
                    time: formatDuration(exposure.exposedFor),
                    grace: exposure.graceHours,
                  })
          }
          warn={exposure.exposedFor !== null}
          bars={[
            {
              label: t('threat.bar.secured', {
                percent: shareOf(exposure.defenceValue, exposure.threshold),
              }),
              percent: shareOf(exposure.defenceValue, exposure.threshold),
              goodAbove: true,
            },
          ]}
          wayOut={exposure.exposedFor === null ? null : t('threat.wayOut.exposure')}
          rows={[
            { label: t('overview.defenceValue'), value: exposure.defenceValue },
            { label: t('overview.conquestThreshold'), value: exposure.threshold },
          ]}
        />
      )}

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

      {vigil && (
        <ThreatPanel
          title={t(`vigil.title${early}`)}
          state={t(vigil.over ? `vigil.over${early}` : `vigil.under${early}`)}
          warn={vigil.over}
          bars={[
            {
              label: t(`vigil.bar${early}`, { percent: shareOf(vigil.gathered, vigil.line) }),
              percent: shareOf(vigil.gathered, vigil.line),
              goodAbove: false,
            },
          ]}
          wayOut={vigil.over ? t('vigil.wayOut') : null}
          rows={[
            { label: t('vigil.gathered'), value: vigil.gathered },
            { label: t(`vigil.line${early}`), value: vigil.line },
          ]}
        />
      )}
    </>
  );
}
