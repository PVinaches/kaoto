import { assert } from 'chai';
import { MIN_CAMEL_VERSION_FOR_TEST } from '../../constants';
import { getLauncherVersionAtLeast } from '../../utils/Version';

suite('Version - getLauncherVersionAtLeast', () => {
	test('Should raise community launchers older than the minimum version', () => {
		assert.equal(getLauncherVersionAtLeast('4.18.4', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
		assert.equal(getLauncherVersionAtLeast('4.14.9', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
		assert.equal(getLauncherVersionAtLeast('4.10.7', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
	});

	test('Should raise Red Hat launchers older than the minimum version', () => {
		assert.equal(getLauncherVersionAtLeast('4.18.4.redhat-00008', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
		assert.equal(getLauncherVersionAtLeast('4.14.2.redhat-00006', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
	});

	test('Should keep Red Hat launchers that already meet the minimum version', () => {
		assert.equal(getLauncherVersionAtLeast('4.22.1.redhat-00021', MIN_CAMEL_VERSION_FOR_TEST), '4.22.1.redhat-00021');
	});

	test('Should keep community launchers from the minimum version on', () => {
		assert.equal(getLauncherVersionAtLeast('4.22.1', MIN_CAMEL_VERSION_FOR_TEST), '4.22.1');
		assert.equal(getLauncherVersionAtLeast('4.22.2', MIN_CAMEL_VERSION_FOR_TEST), '4.22.2');
		assert.equal(getLauncherVersionAtLeast('4.23.0', MIN_CAMEL_VERSION_FOR_TEST), '4.23.0');
	});

	test('Should fall back to the minimum version when the version cannot be read', () => {
		assert.equal(getLauncherVersionAtLeast('latest', MIN_CAMEL_VERSION_FOR_TEST), MIN_CAMEL_VERSION_FOR_TEST);
	});
});
