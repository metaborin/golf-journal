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

    def test_intro_and_distance(self):
        self.assertEqual(narration('1番、パー、フォー。365ヤード。'), '1ばん、パーフォーです。365ヤード。')
        self.assertEqual(narration('7ばん、パースリー、110ヤード。'), '7ばん、パースリーです。ひゃくじゅうヤード。')
        self.assertEqual(narration('110から120ヤード。1110ヤード。110番。'),
                         'ひゃくじゅうから120ヤード。1110ヤード。110番。')

    def test_ball_and_landing(self):
        self.assertEqual(narration('右奥を空け、手前へ。'), 'みぎおくには残さず、手前へ。')
        self.assertEqual(narration('止め所、落とし所。中央で止まる球。手前に止めましょう。'),
                         'とめどころ、おとしどころ。中央でとまるたま。手前にとめましょう。')
        self.assertEqual(narration('奥から下ります。池が見える。前が開ける。'),
                         '奥からくだります。池がみえる。前がひらける。')

    def test_swing_and_wind(self):
        self.assertEqual(narration('強振せず、バランスを保てる振り幅で。ふりはばを確認。'),
                         'きょうしんせず、バランスをたもてるフリハバで。フリハバを確認。')
        line = '風の影響。風に合わせて。風向き、追い風、向かい風、強風。'
        spoken = 'かぜの影響。かぜに合わせて。かざむき、追い風、向かい風、強風。'
        self.assertEqual(narration(line), spoken)
        self.assertEqual(narration(spoken), spoken)
        self.assertEqual(narration('強い風が吹く。向かい風の時は追い風と違う。'),
                         '強いかぜが吹く。向かい風の時は追い風と違う。')


if __name__ == '__main__':
    unittest.main()
