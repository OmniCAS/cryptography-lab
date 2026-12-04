"""Recompute published local identities, without importing upstream attack code."""
import unittest

from cryptolab.research_checks import BINARY, PRIME, INV, SBOX, check_aes, check_seed, multiply


class ResearchMechanismChecks(unittest.TestCase):
    def test_field_and_sbox_match_standard_aes_anchors(self):
        self.assertEqual(multiply(0x57, 0x83), 0xC1)
        self.assertEqual(SBOX[0], 0x63)
        self.assertEqual(SBOX[0x53], 0xED)
        for value in range(1, 256):
            self.assertEqual(multiply(value, INV[value]), 1)

    def test_bridge_exceptions_and_all_affine_maps_of_the_synthetic_multiset(self):
        result = check_aes()
        self.assertEqual(result['status'], 'passed')
        self.assertEqual(result['nonexceptionalBridgePairs'], 64770)
        self.assertEqual(result['exceptionalPairsChecked'], 510)
        self.assertEqual(result['affineMapsChecked'], 65280)
        self.assertTrue(result['pairwiseVsSingleSumP7'])

    def test_fourteen_public_parameter_seeds_and_reverse_generator(self):
        results = [check_seed(row) for row in PRIME] + [check_seed(row, True) for row in BINARY]
        self.assertEqual(len(results), 14)
        for row in results:
            self.assertTrue(row['passed'])
            self.assertEqual(row['generatedSeed'], row['expectedSeed'])
            self.assertEqual(len(row['generatedSeed']), 40)


if __name__ == '__main__':
    unittest.main()
