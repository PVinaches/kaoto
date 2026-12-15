/**
 * Copyright 2025 Red Hat, Inc. and/or its affiliates.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *        http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { compare, validate } from 'compare-versions';

export function normalizeVersionForSemver(version: string): string {
	return version.replace(/\.redhat-\d+$/, '');
}

export function isRedHatBuild(version: string): boolean {
	return version.includes('.redhat-');
}

/**
 * Returns `version` when it is at least `minVersion` (ignoring any `.redhat-*` suffix), otherwise `minVersion`.
 * Used so Camel Launcher `test` commands never run on launchers older than 4.22 (which delegate to the broken JBang
 * `CitrusJBang.java` shim instead of running Citrus natively), while keeping `4.22.1.redhat-*` launchers as-is.
 */
export function getLauncherVersionAtLeast(version: string, minVersion: string): string {
	const normalized = normalizeVersionForSemver(version);
	if (!validate(normalized) || !validate(minVersion)) {
		return minVersion;
	}
	return compare(normalized, minVersion, '>=') ? version : minVersion;
}
