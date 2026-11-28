import type { Report } from '@slow-matter/core';
import { buildingName, t } from '../i18n';

export function reportText(report: Report): string {
  return t('report.buildComplete', {
    building: buildingName(report.building),
    level: report.level,
    planet: t('planet.homeworld'),
  });
}
