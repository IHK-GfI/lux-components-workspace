import { chain, Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { styleText } from 'node:util';
import { updateDep } from '../../update-dependencies/index';
import { Options } from '../../utility/types';
import { finish, messageInfoRule, messageSuccessRule } from '../../utility/util';

export function update211200(options: Options, runNpmInstall = true): Rule {
  return (_tree: Tree, _context: SchematicContext) => {
    return chain([
      messageInfoRule(`Die LUX-Components werden auf die Version 21.12.0 aktualisiert...`),
      messageInfoRule(`Die Datei "package.json" wird angepasst...`),
      updateDep('@ihk-gfi/lux-components', '21.12.0', false),
      messageSuccessRule(`Die LUX-Components wurden auf die Version 21.12.0 aktualisiert.`),
      finish(runNpmInstall, `${styleText('yellowBright', 'Fertig!')}`)
    ]);
  };
}
