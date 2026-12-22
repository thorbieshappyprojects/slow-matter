import type { RaidAssessment, RiskRating } from '@slow-matter/core';
import { t } from '../i18n';

const rating = (value: RiskRating) =>
  typeof value === 'number'
    ? t('threat.estimate', { percent: value })
    : t(`threat.rating.${value}`);

export function riskText(assessment: RaidAssessment): string {
  if (assessment.exact) return t(`home.threat.${assessment.exact.state}`);
  const stock = t('threat.stockRisk', { value: rating(assessment.stock) });
  if (assessment.early) return [stock, t('home.threat.early')].join(' · ');
  return assessment.defence === null
    ? stock
    : [stock, t('threat.protection', { value: rating(assessment.defence) })].join(' · ');
}
