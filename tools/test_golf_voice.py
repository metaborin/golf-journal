"""Run with python tools/test_golf_voice.py from the site directory."""
import unittest

from golf_voice import narration


class GuideReadings(unittest.TestCase):
    def test_body_and_ball(self):
        self.assertEqual(narration('朝一番で体が重い。平らで球が浮いている。'),
                         '朝一番でからだが重い。平らでたまが浮いている。')
        self.assertEqual(narration('沈んだ球を、体の正面に。'), '沈んだたまを、からだの正面に。')

    def test_course_terms(self):
        self.assertEqual(narration('左の砂を避け、すなごえは控える。'),
                         '左のバンカーを避け、バンカーごえは控える。')
        self.assertEqual(narration('バンカー越え。右のバンカー。'),
                         'バンカーごえ。右のバンカー。')
        self.assertEqual(narration('全体は上り。池を越すなら打球と体重移動に注意。'),
                         'ぜんたいは上り。池を越すなら打球と体重移動に注意。')
        self.assertEqual(narration('手前の砂から。奥へは出すな。'), '手前のバンカーから。奥へは出すな。')


if __name__ == '__main__':
    unittest.main()
