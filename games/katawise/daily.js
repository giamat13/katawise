/* ---------------------------------------------------------------
   A puzzle for every day. A program searched for these and solved each one, so
   every single one can be finished. The first number is the shortest answer.
   A line is: answer, width, depth, squares, kid, Kata, crates, plate, gate.
   Every letter is one square, and SQUARES says what it is in all four seasons.
   --------------------------------------------------------------- */
/*DATA*/
const SQUARES = [
  '1 1 1 1',
  '1# 1# 1# 1#',
  '1 1# 1# 1#',
  '1# 1 1# 1#',
  '1# 1# 1 1#',
  '1# 1# 1# 1',
  '1# 1 1 1',
  '1 1# 1 1',
  '1 1 1# 1',
  '1 1 1 1#',
  '1# 1# 1 1',
  '1 1 1# 1#',
  '1# 1 1# 1',
  '1 1# 1 1#',
  '1# 1 1 1#',
  '1 1# 1# 1',
  '1* 1~ 1~ 1~',
  '1* 1~ 0 1~',
  '2 2 2 2',
  '3 3 3 3',
  '2 1 1 1',
  '1 2 1 1',
  '1 1 2 1',
  '1 1 1 2',
  '1 3 3 3',
  '3 1 3 3',
  '3 3 1 3',
  '3 3 3 1',
  '1= 1= 1= 1=',
  '1S 1= 1= 1=',
  '1= 1S 1= 1=',
  '1S 1S 1= 1=',
  '1= 1= 1S 1=',
  '1S 1= 1S 1=',
  '1= 1S 1S 1=',
  '1S 1S 1S 1=',
  '1= 1= 1= 1S',
  '1S 1= 1= 1S',
  '1= 1S 1= 1S',
  '1S 1S 1= 1S',
  '1= 1= 1S 1S',
  '1S 1= 1S 1S',
  '1= 1S 1S 1S',
  '1S 1S 1S 1S',
  '3= 3= 3= 3=',
  '2= 1= 1= 1=',
  '4 4 4 4',
  '4 1 1 1',
  '1 4 1 1',
  '1 1 4 1',
  '1 1 1 4',
  '3 1 1 1',
  '1 3 1 1',
  '1 1 3 1',
  '1 1 1 3',
  '. . . .',
  '1T 1T 1T 1T',
];
const DAYS = [
  `
16 5 4 4bbbbbbbbaadbra3aaa3 69 70 - - -
15 7 5 3abbbb3abbbbbaabbbbbaoaaaaaag3aaaa3 133 13 - - -
15 5 5 3qab4aabbbbafbbbbabb33a3b 22 52 - - -
15 7 4 aabbbb3aaabbbbaaabaaa3adar33 9 104 - - -
15 7 4 4bbbba3abbbbrpabbbbfa3bbbba3 82 68 - - -
15 7 5 4aaaab3aaaabbaqaaaeaaaaaabbbaaaabb3 13 14 - - -
15 7 4 3aaaaaaaaaababaaabbVbaabbbra 30 26 - - -
15 7 5 4aaaca3aaaalfaaaaaabaaaabbbb33abbb3 90 88 - - -
15 7 5 3bbbbbbbaaBbbbbbbabbbbbbabbbb3anbbb 65 43 - - -
15 5 4 abbb4bbea3bbabab3daa 14 8 - - -
15 6 5 4aaaa4amaaabaabbbbaabbbbaeabbb 56 10 - - -
15 5 4 abbb3abbb3aabbb3yvb3 40 56 - - -
17 5 5 4baa4bbba3bbbeabbaqa3bbbb 67 77 - - -
15 5 4 barg4bbqbbbbabb3aab3 56 43 - - -
15 6 5 4bbbb4bbbbbaayaoaaabbbbb3bbb33 78 71 - - -
15 7 5 4babbb4bbkYbbbbaqabbbbabbbbbbbbbbbb 127 107 - - -
15 6 4 4aabbbaaaaebaafbaa3aaa33 17 21 - - -
15 6 5 4aabb3aabbbbaabbdgaabbbaaaaaaB 19 46 - - -
15 5 5 4bbb3abbbbabbbbfaabbbbaya 55 49 - - -
16 6 5 4aaabbaaabbbaabbbbtvabyaa3aaa3 113 108 - - -
15 7 5 3qaBaa3aabbabbbbbbbbbbbbbbbb3bbbbbb 46 78 - - -
15 5 4 3daa4qabaaabbbb3bb33 49 70 - - -
15 6 5 4aAab3aqbabbabbbbbabbbbb3bbb33 9 36 - - -
15 6 5 4aabb4acaabbabbbbbafbbbb3abbbb 85 39 - - -
15 7 5 4bbbbb3ababbbbababbababacadb3bbbbbb 79 19 - - -
15 5 5 4aab4aqeabbbbbbbbbbbbbbb3 55 83 - - -
15 6 5 4abbb4abbbbbaaaqababbbeb3bbaa3 103 27 - - -
15 5 4 4bba3abaqbababba3fa3 38 43 - - -
15 6 5 4bbbb4bbbbbaeafaaaabbbbb3bbbb3 48 11 - - -
15 5 5 aaaa3bbbabbbbdabbbra3bbbb 75 68 - - -
15 6 4 4ataa3ut1aaaaaaaaa3aaa33 43 74 - - -
15 6 4 3aeaa3bbbbqabbbbbbb3bbbb 1 35 - - -
15 5 4 4aqa3aaabbaaaeaaaaa3 14 23 - - -
15 6 4 3bbbb3bbbbbaaqaaada3aaa3 36 83 - - -
15 6 5 4bbda3bbbmrabaaabbbbbbbbbbbbb3 13 101 - - -
15 7 4 4bbbbb3bbbbbbbaqaafaa3aabbba 42 83 - - -
18 6 5 3bbba3bbbbaaabbbaadabbaa3aqaa3 72 94 - - -
15 6 4 aoafa3abbbb3bbbbbb33bbbb 6 28 - - -
16 6 5 4aara3aaabbbaadaaaabbbbbabbbb3 94 107 - - -
15 5 5 3aaa4faaababbbbqabbb33bbb 33 41 - - -
17 7 5 4bbbbb3bbbbbaaafaabaabbbaqaab3bbb3a 49 47 - - -
15 7 4 3bbbaa3aapaebbabbbbbb3bbbb3b 4 70 - - -
16 6 4 aaaaa3aaabb3aarafaaabbg3 76 46 - - -
15 5 4 4aaaaaqaaawtaaa3aaaa 62 11 - - -
14 7 4 3aaaaa4aaaaaaaaaaaaaa3aaazwa 35 25 - - -
15 7 5 abbbbbbabbbbbbiaraabbabbbebba3bbaab 33 112 - - -
15 7 5 4aaaaa3aqaaabbkgbbbbbbbbbbbbbbbbbbb 116 50 - - -
15 7 4 4Bvaaa4ardaaa3abaaaaa33aaa33 23 98 - - -
15 7 4 bbabbb3bbfyvbbbbaabbb33abbbb 2 66 - - -
15 6 4 4afaa3bbbaaababraabaaaaa 25 13 - - -
15 6 4 3bbaa4arbaaaaqaaaa3aaaa3 51 55 - - -
16 5 5 adaa3babbbbabbbbabbb3raa3 98 75 - - -
15 6 5 4bbbb3bbbbbbabbbbbaBarbbabbaa3 58 42 - - -`,
  `
17 5 4 4aaa3aaaazbaaaaa3aaa 38 69 26 - -
17 7 4 3aaaaa4aaaaaataaaaaaa3aaaaa3 66 41 99 - -
17 5 5 3aaaaaaaaaaaqaaBaaabaaaa3 68 40 8 - -
18 6 5 4aaaa4taaaa3baaaaaaaaaaa3aab33 77 36 21 - -
17 6 5 4abaa3ataaaaaaaaaaaaaaaa33aaa3 101 61 52 - -
17 7 4 4aaaaa4yapaaaaaaaaaabaaaaaaa 75 63 40 - -
17 7 4 4aaaaa4aabaaaaaaaarat3aaaa3a 79 104 73 - -
17 7 5 3aaaaa3aabaaa3aaaaaaaaabqaaa33afbaa 84 136 50 - -
18 7 4 3aaaaa3aaaZoaaaaaaaab3aaaa33 75 10 96 - -
17 6 5 3aaaa3aaaaaaaaaaaaaraaaaayba33 38 55 98 - -
18 5 4 3aab4aaaaaaaaba3a03a 34 37 68 - -
17 7 5 4aaaaa3aaaaaAaaaaaaaaaaaaaaa33aaaaa 74 117 51 - -
17 6 5 3aaaaaaaaaaaaaaaaaaaaaaaataaa3 52 55 99 - -
20 7 4 4aaaat3aaaaabaaaaaaaa3aabaa3 78 89 45 - -
18 7 4 aaaaaa3abaaZaaaaaaaaa33aaa33 86 11 71 - -
17 6 5 4aaaa3aaaaaaaaaraayaaaaa3aaa33 64 48 98 - -
17 6 4 3aaaa3taaraaaaaara3aaaaa 89 30 58 - -
19 6 5 3aaaa4aaaaaaaaaaaaaaaaaaa3aata 74 88 7 - -
16 5 4 3aaa4aaaaaaZaab33a3a 22 11 48 - -
17 5 4 Aaaa3aaaaaabbaaqka33 60 76 5 - -
17 6 5 4aaaa3aaaea3aaaaa2aaaaaa3aaa33 103 107 10 - -
17 5 5 4taa4aaaaaaaaaaaaaaa3aba3 68 76 42 - -
17 6 4 3adaa3atabaaaaaaaaaaaaa3 10 79 75 - -
18 7 5 4aaaaa3aaaaaaaaaaaaaaaaaaaaa3yXaaa3 40 100 9 - -
17 7 5 3aaaaa3aaaaaaaaaabtaaaaaaaaa3aaaa33 134 88 15 - -
18 7 4 3aaaaa3aaaaabaaaabAqa3aabba3 51 48 100 - -
17 7 4 aBaaaa3aaaaaaaaaaaaaaa3aaaaa 102 57 12 - -
17 7 4 4aaaaa3aaaaqaaataaaaaaaaaaa3 53 99 66 - -
17 5 4 3aa13aabaaaaaaa3aba3 76 43 12 - -
17 5 5 aaZa4aaaaaaaqaaaaaaaa3aa3 56 2 66 - -
17 7 4 aaaaaa4aaaaaaaaaaaaaAa3aaaa3 2 20 71 - -
17 5 5 4zaa4aaaaaaaaaaaaaaa3aaaa 88 76 43 - -
17 6 4 4aaaa4aazaaaaaaaab3aaaa3 92 56 16 - -
17 5 4 3aaa4zaaraaaaaaaaaa3 32 65 33 - -
16 5 4 4aayaaaaaabaaaa33aaa 71 23 66 - -
17 5 4 aaaa3aaaaaaabab3aB33 33 57 68 - -
17 7 4 4aaaaa3aaaaaaaabaaazaaaaaa33 101 103 37 - -
17 6 5 3aaaa4aaaaaaaaaaaaataaaaa3aa3a 53 49 100 - -
17 7 4 3aaaaa4aaaaaaaaaaaaaa33taaa3 32 23 68 - -
17 6 5 4aaaa3Baaaaaaaaaaaaaaaaa3aaaaa 116 66 52 - -
17 6 5 aaaaa4aabaaaaaaaraaabaaB33aaa3 42 53 75 - -
17 7 5 4aaaaa3yaaaaaaaaaaaaaaaaaaaa33aaaaa 32 112 47 - -
17 6 4 3aaaa4aataqaaaaaaa33aa33 76 32 88 - -
17 5 5 3aaa4aaaqaaaaaazaaaba3aaa 74 15 63 - -
16 7 5 3aaaaa4aaaaaAabaaaaaaaaaaaaa3aaaaa3 17 47 78 - -
19 5 4 4aaa3yaaaaaaaab3aaa3 76 65 33 - -
16 7 4 4aaa2a3aaaaababaaaaaaa3aaaa3 67 88 8 - -
17 5 5 3aaaaaaabaaaaalAaaba3aaaa 71 40 88 - -
17 7 4 3ataaabaaaaaaaaaaaaabaaaaaa3 5 58 12 - -
17 7 5 3aaaaa3aaaaabaaaazaaaaaaaaba3aaaaaa 81 122 60 - -
17 7 4 4aaaaa3aaaaaaaaaaaaaa3a1baaa 88 79 47 - -
17 5 5 4aaa4aaaaaaaaabtaaaa3aaa3 7 40 63 - -
17 7 5 Aaaaaa4aaaaaaaaaaaaaaaaaaaaa33aaaa3 131 0 96 - -`,
  `
22 8 5 aaaaaaa4aaaaaaaaaaaaaaaaaaaaaaaa3Aaaaaa3 77 33 94 - -
22 8 5 3aaaaaa4aaaaaaaaaabaaaaaa2aajaaa3abaaa33 25 145 60 - -
22 7 4 aaaaaa3aaBaabaaaaaaaa33aaab3 93 37 103 - -
22 8 4 3tqaaaa4aabbabaaaabbaaaaaaabaaa3 76 26 69 - -
22 6 4 4aaaa4aaaaaataaaab3aaaB3 44 60 88 - -
22 8 4 3aaaaAU3aaaaaaaaaaaaaaaa3aaaaaa3 10 70 81 - -
22 8 5 40abaaa4aaaaaaa3aaaaaaaaaaaaaaaa3aaaaa3a 104 41 21 - -
23 7 4 3aaaaaabaaaaa3aaaalya3aaaa3a 48 75 99 - -
22 8 4 4aaaaaa3aaaaaaaaaaabaazaa3aaaaao 38 118 59 - -
22 7 5 aaaaaa3abaazaaaaaAaaaabaaaaaaaaaaa3 47 116 15 - -
22 8 4 4aaaaaa3aaaaaaaabaaaaaazaaaaaaa3 6 119 41 - -
22 7 5 4aabaa3aaaafaaaaaaaaZaaaaaaa3aaaaa3 4 20 43 - -
22 7 5 4aaaacaaaaaaa3aaabaaaaaaaaaa3aaba30 111 69 116 - -
22 8 5 3aAaaba3aaaqaaaaaaaaaaqaaaaaaaaaaaaaaa3a 93 42 94 - -
22 7 5 4aaraa4aaraaaaaaaabWaaaaaata33aaaaa 81 54 80 - -
22 8 4 4aaaaaa4aaabbba3aaaaaaaa3aaaazaa 89 93 19 - -
23 8 4 4aabaaa3aaabaaaaaaaaraat3aaaaa33 46 119 50 - -
22 8 4 3baataa3araaaaaaaajaaaaa3aaaaaa3 107 36 113 - -
22 7 5 4abaaa3aaanaaaqbbaaazabbaaaa33aaaa3 56 125 114 - -
23 6 5 4aaaa4aaaaaaaabbaazaraaa3aaa33 16 108 39 - -
22 6 5 31aaaaaaaaaaadaaaaaaaaaaaaba3a 62 61 110 - -
22 8 4 3aaaaaa3aaaaaaaabaaaaaayaaaaaa33 42 119 113 - -
22 6 4 4aaaa4aaabraaaaaao3azaa3 91 92 16 - -
23 8 4 3aaaaab4aaaaaaaaaaayaabaa3aaaaa3 17 115 53 - -
22 6 5 3baaa3aaaaaaabaaabaaaart33aa33 80 83 97 - -
22 6 4 4aaaa3aacaatapaaaa3baaa3 69 35 55 - -
22 8 5 4aaaaaa3aaaaqaa3aaasaaaaaaaaraaaataaaa33 51 153 140 - -
22 7 4 4aaaaa3awaaaaataaaaab3aaaaaa 19 70 75 - -
22 7 5 4aaaaa3aaaaaaaaaaaaaaaaaaaaa33yaaa3 71 100 12 - -
22 6 5 4aaaaaataaaaaaaabaaaqaaaaaaa3a 115 97 82 - -
22 8 5 3aaaaaa4aaaazaaabaaaaaaaaaaaaaaa3aagaaa3 158 92 25 - -
22 8 5 4aaaaaa3aaatUaaaaaaaUaaaaaaaaaaa33aaaaaa 84 60 14 - -
22 8 4 aaaabaa3aataaqaaaaaaaaaa3aabbaa3 90 42 85 - -
22 8 5 4aaabba3aaaaaaaaaaaaabaaaaaaaaaa3aaaaZa3 3 37 92 - -
22 6 5 4aaaa3aaaataaaararaaqaaaaaaa33 101 10 82 - -
22 6 4 4aaaa3aaa0aaaaaaaa3aaba3 28 33 87 - -
22 7 5 4aaaab3aaaapaaaaaaabaaaaaaaaaaaAaa3 45 31 47 - -
22 8 5 3aaabaa4aaaaaaaaaaaabaaaaaaaaaaa33aaAa33 137 36 92 - -
22 6 5 3aaaa3aaaaaaaaaaqaaaraaaB3aaa3 39 84 52 - -
22 8 5 araaaaa4aaqaaaaabaaaazaaaaaaaaaa3aaaaaa3 42 141 49 - -
22 7 4 4aaaaaaaaaaaZUabaaaaa3aaaaa3 88 13 72 - -
22 6 5 aaaVa4qaaaaatraAaabaaaaa33aa3a 47 12 75 - -
22 6 5 3aaBU4aaaaaaaabaaaaaaaaa3abaa3 48 94 110 - -
22 7 5 4baaaa4aaBaataaqaaaaaabaaaaa3aaaa3a 101 117 43 - -
24 7 5 3qaaaaaaaqaaa3baaaaaaaaaataa33aaa33 100 95 78 - -
22 8 5 4aaataaaaaaaaaaaaabaaaaaaaaaaaaa3ababa33 90 44 26 - -
22 7 4 4aaaaa4aababaaaaaaaaa3aZaba3 88 23 75 - -
22 6 5 aataa3aaaaaaaabbaaaaaaabaaaaa3 112 2 46 - -
22 7 5 4aa2bb4aaaabbaaaabbbaaaaaaqa33aaa33 125 108 94 - -
22 7 5 4aaaaaaaaaaaa3abaaaaaaaaaaqB33aaaaa 127 62 86 - -
22 8 4 4ataaaa3aaaabaaaaaaaaaaa3ababbb3 70 2 22 - -
22 6 5 4aaaa4aaaaaaaabbaayaabaa3abba3 67 48 98 - -
22 8 5 4aaaaaaaaaaaaaabaaayaaaaaaaaaaab3aaaaaa3 98 139 70 - -`,
  `
28 8 4 3azaaba4aaabAaabaaaaaraa3aaaaaa3 44 98 77 - -
28 6 4 4tqaa4abqAaaaaaaabaaaaaa 22 1 88 - -
28 8 4 4aaaaaa3aaabbaaaaraaaaaa33aa20aa 37 124 106 - -
28 6 5 aaaaa4babaaaaaaaaaaqabaaaAaaa3 13 115 82 - -
28 6 5 3iaab4aaaaaabbgbaaaaaaaa3aaaaA 19 29 67 - -
28 8 4 aaaabaa4aaaraaa3aaabbaaa33aayaa3 108 124 42 - -
28 8 5 aaaZaaa3aaabbaa3aaabbAqaaaabaaaa3aaaaaab 13 3 150 - -
28 6 5 aaaaa4aaaaAaaaaAaaaZaBab3aaa33 25 19 16 - -
29 8 5 3aaaaaa3aa0bbaaaaaaaaaeaabqabaaaa3aaaaa3 125 50 93 - -
28 8 5 4baa0aa4aaaraaaaabaaaaaaaamqaaaa3aaaaa33 66 44 145 - -
29 8 5 4aaUaaa4aaayaaabaaaaaaabaaaaaraa33aaaaa3 115 83 142 - -
28 8 5 aboaaaa4aaaaraaaa1abaaaaaabbaaaaaaaaaaaa 46 97 101 - -
28 6 5 4aabb4aaaaaaabraaayaaaaaaaaa33 8 108 70 - -
28 7 4 4aaaaa3aaaoaaaAaaabababaaaaa 49 98 96 - -
30 8 4 3aaaaaaa2baabaaaXaaaadaa33aaaa33 2 104 116 - -
28 8 5 3aaabaa4aayaaaaababaayaaaaaabaaaaaaaaa33 114 101 65 - -
28 6 5 4aarr3aaaaaaaaabaaaaabat3aaa13 112 53 69 - -
30 7 5 aaatabaaraafaaaaabbbaaaaaaaa3aaaaa3 93 3 47 - -
28 6 5 4aaaa3aaaaaaaaaqaataraZaaaaa33 53 108 82 - -
28 8 5 4aaaaabaaaqaaaaaaaaaaaraaabaaaaa3Bbaaa3a 18 113 134 - -
28 8 5 4aaaaaa4aaaaaaa3aaabaaabatqaaeaa3aabaaa3 6 25 150 - -
29 6 4 aaaaq4abadaaaaaaba32aaa3 50 91 82 - -
28 6 4 3bbbaakaaaaaab2aqaaaaaaa 7 86 31 - -
28 7 4 3fbaaa3aqaabaaaaaqaaaaabbba3 61 85 74 - -
29 8 4 4aaaaba4aaalaayaaaakabaa33abaaaa 62 110 115 - -
28 8 5 4aaaaaa3aaaaaaaaaaaaaaaaaabtabaaaaaayaaa 159 107 117 - -
29 6 5 4aaba3aaaoaaaabbfaaabbataaaa33 42 53 13 - -
28 6 5 3aaaa4aqaaaaeaaqbtarraaa3aaaaa 1 107 73 - -
29 8 4 4bbbaaa4aaaraaaaaaabaaaa3aatdaa3 90 123 10 - -
29 8 4 4taabaa3aaaaara3aaaaraaa3aaaaa33 105 65 110 - -
28 6 4 4prqaaaacaaabaaaaaaaaa33 55 50 37 - -
28 6 5 3aabb4aaazaaabaabaaaaaaa3zaaaa 23 115 70 - -
28 6 4 4aaaa4aaaabaaaaoaa3aabt3 54 46 79 - -
28 8 4 3aaaaaa4aaazaagaaaaaaraa3babba33 44 11 86 - -
28 6 4 3aaaa4aaqa2aaaaaaaa3ab33 83 82 64 - -
27 7 4 4aaaba31araaa3aaaabaaa3aaa3a 77 63 67 - -
32 6 5 aaaaa4aabaaaaaaalazabaaa3aaeb3 47 78 22 - -
28 8 5 40abaaaaaUabaaa3aaaaaaaaaaabaaaaaaabaaaa 87 89 22 - -
29 8 4 3aoaaaa3azaaaab3aaaaaaaa33aaaa3a 97 73 54 - -
28 6 4 3aaaaaaabaaaaaayaa3lyba3 50 68 82 - -
28 8 4 4aaaaa24aaqaaaaaanabaaaa3aaaaa33 82 102 81 - -
28 8 5 3aaaaaa4aaaaaaaaaaaaaaaaabaaayaaaaaakaaa 138 69 33 - -
29 6 4 4aaoa4aaAaaaadaara3qbaa3 2 19 82 - -
28 6 4 aaaaa3atbaaaaaaraaazbaa3 22 31 40 - -
29 8 5 abaAaaa3aataaaa3aaaaaaaaaaaaaaaba3aaaaaa 2 90 14 - -
28 8 4 3aaaaaa4aaabbaataeaaaraa3aaabaaa 18 47 114 - -
29 8 4 3babaaa3aaaaaraaaaaabaqa3taaaa33 117 57 46 - -
28 7 4 3tbaaa3aaaafaaaqbaaaa3aaaaa3 96 1 12 - -
28 7 4 3gaaaa4aaaaaraaeaaaaatabaaa3 73 49 12 - -
31 7 4 4abaaa3aaazUabbaaaraaaaabaa3 87 67 40 - -
29 7 4 4aabAa3aoaaqaaaaabaaa3aaaa33 50 88 71 - -
30 8 5 3baaaaaaaaaaaaqzabaaaaaaaaabaaaa3azaaaa3 66 135 146 - -
28 6 4 3afba3aqaaaaaaqbaa3aaaat 20 95 32 - -`,
  `
32 7 4 3araaa3aaibaaBaaaaaaa3aaaab3 29 41 31,93 - -
32 7 4 3bbaaa4Baaaraaabbzaaa3zcaa33 66 50 92,65 - -
31 7 5 3aaaaaaaaaaaataaaafabaaabaaa3aaaq3a 89 118 61,66 - -
31 7 5 4aaaaa3aarba0aaayaaaaaqaabaa3aaaaaa 126 47 128,93 - -
31 6 4 42faa3bbalaaakaaaaa3baa3 86 49 85,61 - -
31 6 5 4aaa23aaayaaaaabbaaaaaaa3aa1a3 93 87 70,34 - -
31 6 5 3aaaa3baabfaaaabbaaaeaZa3aaba3 17 22 7,101 - -
33 7 5 aataaa3abaaaaaabbbbabaaadxaa3abbbaa 23 2 95,128 - -
32 7 5 4aaaab4aabzjaaaaBabbaaaaaaaaaaaaaa3 4 51 117,82 - -
31 7 4 4abbbaaara0aababaaaAa3aaaaaB 40 27 8,93 - -
31 7 4 3afaZaaaaaAab3aWaaaaa3aaaaa3 53 10 78,86 - -
32 7 4 3aaqaaaatbbbAaaabbbaaa3aaaAa 26 98 6,47 - -
31 8 5 3aaaaaa4aaaaaabaayabaabaaabaaaaa3aaaaa33 34 97 30,81 - -
31 7 5 4aaaba4aaaaqaaaaaaabaaaaaaar3aaataa 129 137 47,13 - -
31 6 4 4aa0q3aaabbaaanaaaaaaqa3 54 27 63,17 - -
31 7 5 31aaaa3b2aaaaaaaaaaaaabbbaaaaAaaka3 84 64 78,8 - -
31 7 5 4abaaa4tababaaaabzaaaafmaaaaaaaraaa 17 77 38,45 - -
32 8 5 4aaaaaaaaaaaaafnaaaaadaaaaaaaara3yaaaaa3 87 153 134,113 - -
31 7 5 4aaaabaaafa0baabaaabaabaaaat3aaaaa3 13 46 58,90 - -
31 6 5 4bara3aaaaoaaabbeaataaaaaaaa33 20 49 9,40 - -
33 6 5 aaaab4abbqaa0bbabaaaaaaaa3aa3a 52 42 3,70 - -
32 6 5 4aanb4aadaaaaabbaaaaazaa33aaa3 102 81 2,99 - -
31 7 4 a1afaa3aaaadaaabaabab33aabb3 64 57 96,12 - -
32 7 4 4abaaa3aalaaa1aakYqab33aaaa3 24 69 71,99 - -
31 7 5 3aabba4aaabbaaaaabaaa2aaacaa3aaaab3 64 126 47,27 - -
32 8 4 3maqaba4aaeaaaaaaabaaaaa3aaaat33 4 29 9,72 - -
32 8 4 4aaaaac3aaazaba3aaaaaAaa3aabbaqa 35 107 46,14 - -
31 8 5 4Zaaaaaaaafaaaaaaabbaaabaabbaaay3aaaaa33 7 71 9,128 - -
31 6 5 tbbab3abaaaaaaaaBaaaaaaa33aaa3 9 60 108,40 - -
33 7 4 3aaaaa3aaabb2aaadaaqabbaAba3 76 96 73,45 - -
31 7 5 4abbbaaaaaqaaaadaabaaaaaaaaaaataaa3 41 135 36,116 - -
31 6 4 4aaya4aaaba3iaqaaaaUabaa 91 75 61,37 - -
31 8 5 3aaaaaa4tacaaaaaaaabaaaaareaaVaa3aabyb33 137 48 107,27 - -
31 7 4 aaaaaa3aamaaa3aasaaaaaba0aat 8 55 16,51 - -
31 7 5 4aaaaa3Aaaaaa3amaaaaaaaaaqaa3abbbb3 17 112 96,27 - -
31 7 4 baaaba3baaaaraaaaabaa3aabb0b 15 54 89,99 - -
33 6 4 3araa4abaaaaaaabaayaaaa3 25 42 64,11 - -
31 7 5 4aaaaa4baaaaa2baaaaaacaaaaaataaaa33 82 118 85,64 - -
31 7 5 4aaaaa3aaaaabaaqaba1aaayaaad3aaaa33 62 89 92,57 - -
30 6 5 3aaah4battataaaaaabaaaaaaaaaaa 3 101 38,63 - -
31 6 5 4aaaa3aaaaAaajXabaaaraaa33aaaa 119 10 49,79 - -
31 8 5 3aaabaa3aaaabaaaaaaa1bfaaaaaaeaa33babbb3 53 100 54,94 - -
31 7 4 4aaaaayaaqaaaaaraabbba3aZab3 25 34 53,64 - -
31 8 4 4aaaaaa4aaaaaaaaaabaazaaaaaokaa3 115 21 26,58 - -
32 8 5 3akaAaa3aabbbab3aaadaaaabaabbaaa3aaaaaa3 3 124 48,9 - -
32 8 5 3aaaaaa3aaabaAaaaraaaabatqaearaaa3aabaa3 21 64 108,61 - -
32 6 4 4aaay3aabaaaBaaaaaabba33 66 28 31,84 - -
32 6 4 4aaaa3aazasaaaacaa3aba33 40 8 52,58 - -
32 8 5 4aaaaBa4abbaaaaazaafaaaaaaeaaaaaa3aaaaa3 34 85 57,137 - -
31 7 5 3aaaaa3aaaaaaaaaaaaBaaasabaaavaaaaa 11 19 128,137 - -
32 8 4 3abaaaa4aZaaakacaaaaaaaa3abbaaa3 1 9 78,25 - -
31 6 5 3aaaabaaadsaaaaaVaaaaaaa33taaa 1 116 92,10 - -
31 6 5 3afab3aaabbaaaaaaaaaaZqa33aUa3 33 57 76,63 - -`,
  `
34 6 5 4aaaaaAbaqaapaaaZaaabkaa3aaa33 19 66 111 14 104
34 7 5 4ja1aa4aaeaaaaabbbaaaabbaaaaaaa2Uaa 5 32 113 116 109
35 6 5 4aaba4baaaaaaaBaqabaaU0aaaaaaa 43 21 73 94 4
35 7 5 4aaaaaababZaBaaaaqabaahaaaaa3aaab33 95 82 43 116 109
34 6 5 3aaaa4abaeaaaaaaaaatbaaaaaZaa3 51 79 15 100 70
34 8 4 4aaaabz4aaaadiaaaaavaabaaaaaaaa3 89 102 19 74 42
34 8 5 3aaacaaaabcaa1a3abaabaaaaaaaabaaa3aaaaa3 83 93 105 5 45
34 6 5 4aaba4aaaBaaabaaraaaabataaaa33 38 53 80 67 97
34 6 4 3aaba4aadaaqtaabaa33ada3 20 12 64 16 10
34 7 5 4aabaa3raaaaaaarakaaaabbaaaaaaaa1a3 59 102 43 80 79
34 7 5 4aaaaa4aaaabaaaaqaaaaAaabaaabaaaaaa 7 126 82 53 18
34 8 4 4aaaaaa3aaaaawrataaaaaba3aaaaaa3 55 48 109 45 77
34 7 5 4aaaaa4aaaaa1aaabaaaaoaaraaa33baaaa 1 82 92 25 26
33 6 4 3abZa3aaraaabaafsa33aaaa 61 3 55 93 87
34 7 5 4aaaaa3aaaaaaaaaaaaqa0Uaaaaa33bba33 123 92 61 132 27
34 8 4 4aaaaaa4aAaaabaaaaaroaaa33aaalaa 4 105 117 28 60
34 8 4 4aaaaad3aaaaacaaaaaaabta33aaaba3 3 22 41 9 113
34 8 5 3bbaaaa4aaraaaa3a1afaaaaaabaaaaa33aaaaaa 100 97 9 51 52
35 8 4 aaaabbazaaaabbeaaaaaiaaa3aaaaba3 79 103 82 50 114
34 7 5 4aabaa4baaiaBaeaaaabbaaaaaaa3aaaaaa 13 82 78 84 91
36 6 5 3baaaabyaaabaabbeaaaaaaaaaba33 102 67 40 52 83
34 7 5 3aaaaaaaraaaataraabaaaaaaaqa33abaa3 125 48 127 23 22
34 8 4 4aaaaaa4abbfabaaybaaaaaaaaaaaba3 58 48 53 28 124
35 6 4 4aaaa3abaabaaqaraa3Yaa33 16 30 64 67 12
34 8 5 aaaaaaa4aabaa0aBbaaamabaaAaaaaaa3aaaaa33 144 55 110 139 131
36 8 4 4aqqbaa3aaaaafaaaaaakraa33ayaaf3 29 59 54 116 115
35 6 5 araaa3aaoaaabaqaaUbbaapZ33aaa3 50 107 97 38 39
34 6 4 4ataa3aebbbaaaqaaa3aaa33 85 26 88 43 67
35 7 4 4baaaa4aaaraU1abaaaaa3aaaaa3 59 40 64 95 39
34 7 4 4aaaab3aaab1aaaac2aaa33a1b33 68 80 65 16 15
35 7 5 4abaaa4zqaaaa3aabaaaaaaaaaaa33aaaa3 20 7 92 44 9
34 7 4 4baaaa3aaaraaaaybpaaa3aaaa3a 68 43 64 101 108
34 6 5 4aaaa4aaaaaaaraajaaaahaae3aara 11 84 79 88 78
34 8 5 aaaaaaa4a1aaaaaaaaabbaaaaaabaaaa3aaaar33 30 89 150 130 129
34 8 4 aaaaaaa4aaaaaaaaataaataaaaaayaa3 17 85 121 81 89
34 8 5 4aaaaaa4aaaabaaaaacaaXaaaabbaaaaatabAaa3 77 154 28 141 21
34 6 4 3aqba4aaalaaaBabea3baaz3 31 94 85 10 33
34 7 4 4aaaaa3baaabaaaaqaaqa3aaabr3 68 82 92 46 74
34 6 4 abamq3aaaaaaaaaqaaaaaabB 55 47 58 85 13
34 6 5 4aaaa4abaaraaaaaaaaabraa3yaaa3 45 85 104 3 15
34 8 4 3aam0abaaaaaaaaaaababbbaaaaaaaa3 17 36 14 115 51
37 7 4 4aaaaa3aabaakaaqaaeaaAabaaa3 10 105 96 3 4
34 8 4 3aaaaaa4aaaaaaabaobaazaa3qabaaa3 86 26 22 73 33
34 6 4 4aBab3abaadaaaabAaaaaaa3 45 16 33 80 92
34 6 5 Bakaa3abbraaabbabaaaaaaa3aaa33 45 30 82 81 112
34 6 4 aaaaa4baaaba1caaaaa3aa33 49 60 9 17 15
34 8 5 aataaaa3aabaaba3aaaaaaabaaaaqaaa3aaaaaab 48 122 54 67 59
34 6 4 4aaaaaabaza3aajaaaa3zmaa 84 57 14 80 81
35 7 5 4bbbbbaababaataaardaaaaiaaaa3aaaaa3 116 48 50 60 59
34 7 4 aaaaaa3tabbbaaaraaapa3aaaa33 79 35 103 45 17
34 8 5 4aaaaaa4aaaaaaaazaaadabaaabaanaa3aaaaab3 115 16 70 30 110
34 6 4 4aaaa3ab2baaaaaBaa3bqaa3 3 80 40 38 32
34 8 4 4aaaaaa3aaaaaayaaaAqarataaaabaaa 125 119 82 44 45`,
  `
44 8 5 4babbbb4bbaaqbbb2babbbbbaaaBbaaa33aaaa3a 39 136 91,51 115 155
42 8 5 4ybbbbb4aayaaaabbBaaaabbayaaaabb3aaaaab3 144 121 93,94 134 49
42 8 4 4bbbbba4aaVfaaaabbddbbaa3aBVaaaa 25 26 106,42 14 78
42 6 5 aaaaa4aatbaababblaaaaaakarbbb3 4 38 34,40 46 52
42 6 4 3bbba4aanVaadaaazaabtaa3 66 92 41,7 31 79
43 8 4 3yaacaa3aaaaafaaaaabbaya3aabbaa3 11 33 119,54 87 23
42 6 4 3aabgacaaavaaabbaa3abBaa 2 45 61,25 49 52
42 7 5 4ababb3abbanaiabbAaraAaaajaa3aaaaa3 127 56 47,137 102 82
42 6 4 aAana4laaaaaagbbaa3abya3 19 69 85,74 48 7
44 7 4 3abgAa3baragarbbbaaab33Baaa3 29 51 19,75 60 59
42 7 5 4b0aaa3aaaaaaobbqtbjbbbabbbb3btbbb3 122 65 117,12 7 9
43 6 5 3Bfaa4bbbabbabazaaaaaaaa3bbba3 42 61 81,47 17 45
42 7 5 4aaqaa3aaVarabbbrraaabbaataa3bbaaa3 125 130 78,8 112 80
42 7 5 3baaaa4agaaaaaaqqbbaabbaaBaa3baaa3a 55 95 112,93 43 78
42 7 5 4a1aXa3bbbaiasbbbboaebbbaapg33bba33 45 72 54,89 88 102
42 6 4 3gpaa4aqqaabaaabbb3xxaa3 33 25 70,57 67 74
42 6 5 3aaaa3aaaaabaaaabbaabaabaaayay 82 59 56,51 67 26
42 6 4 aaeaa4aaaaaaaaaataaaapaa 39 88 21,3 72 20
42 6 5 3aaba4baaahabbabfaaaabat3arb3a 108 89 80,55 115 38
42 7 5 3aaaaa3bbbbbazbbaaaiaaaaeaaa33bbba3 106 83 75,57 110 92
42 7 4 4aaaaa3aaaaaaaBtaaaaaqaaaha3 102 99 2,81 33 80
44 7 5 4aaababaaaaaaaabbqbqbbba2bab3bbaaa3 23 129 61,96 17 24
42 7 4 3zbbba3aaattabaaazaaa3aeaaa3 53 1 67,80 64 71
42 8 5 3aaaeaa4abbtbra3abbbbaaaaabbbaaa3aaaaaaa 144 11 153,13 73 21
42 8 4 3adaqab3aabrabbbaqdaaaVaaaabbbb3 23 37 41,73 84 4
42 8 4 aagabbb3qaxxaabbasabbbbb3aaAaaa3 94 59 49,89 25 50
42 7 4 aaaaqa3abbaabbaaaaaea3abbaa3 56 104 99,106 57 75
42 7 5 3aabba4baaaaaaajabbya2aabaae3aabb3B 119 34 91,128 23 9
42 8 4 4aaaBbb4aaa1aaabaabqqbbb3nbbbbbb 20 36 48,81 19 11
42 7 4 4rraaaaaaaaaaaaq2bbbbaararb3 61 25 72,68 81 24
44 8 5 bagaaaa3kaaqaaaabaqabaaabaabbaaa3Aabbta3 99 77 81,145 97 89
43 6 5 3abba3aaeaaaaZabaabbbaaa33baz3 10 13 41,112 101 70
44 7 4 3aaabb31neaaaafaaqbbb3qaarb3 30 25 43,71 96 24
42 8 5 4aaaaaa4atbaaaabbbaaafbbaaqaaaab33bbaaa3 131 48 145,105 149 133
44 7 5 aaaaaa4eaaaabbahbabbbbaaaaabbrXbZ3b 49 32 57,65 95 60
42 6 5 3aabb3aaaaaaaabtbajamaaaaabbbb 77 15 99,66 36 51
42 8 4 3aabbaa4aaaaaaa3aaabbaoaa3qbtYbb 23 125 82,114 109 13
42 7 4 4bbbqa4aaaAasaaaaaqaa3Aaaaaa 14 106 93,65 92 4
42 6 5 4bbbbb2bbbaafpaaaqbbbbqab0aaa3 57 96 116,76 58 46
42 6 5 4baan3bbabaabaharabbbA2a3bbba3 73 111 63,74 4 45
42 7 5 4bbbabbaabadbbaqaaabbaaaaeqa33abbb3 109 132 126,87 92 94
43 6 5 3aaaq4aaaaabazaZaaaaaaaaB3aaa3 42 13 78,70 96 16
42 8 4 3aaaaaa3aaaaaaabaatbbbbbaynaaab3 46 50 16,89 92 90
42 6 5 3basa4aaahmabbaaBabbcbaa3bbbbb 104 46 32,74 62 38
43 8 5 3aaaaaa4ZUaqaaaaabaavfabaazabbbbaaabbbb3 62 49 141,100 130 50
41 6 5 taBap3bbbeaabbbatabbbbaa3bbba3 16 0 118,10 58 70
42 8 4 3bbbaaa4bbbacaaabzaaabbaaacaaa3a 69 81 23,45 47 12
42 7 4 abbbaa3bbaact3aaaraaa3raaa33 99 96 71,94 53 10
41 7 4 3aafab3aaaeaaataaaeba33aaafa 1 98 67,11 111 68
42 6 5 3aaaa4aaaAaaabbbabaaablba3bbb3 6 99 106,19 66 16
42 6 4 3aaab4aabbbbaabb1bacaaY3 42 64 2,37 25 13
42 7 5 aqaaaa4sarbbb3fdabbbbaaaaaa13aaaaa3 126 97 78,4 39 38
43 7 4 4bbfaqdaaaaaqbabbaaab33bbba3 60 34 93,75 32 103`,
];
/*END*/
const BANK = DAYS.map(t => t.trim().split('\n')),
  BANK_N = BANK.reduce((n, b) => n + b.length, 0);

/* no: 1..BANK_N. date: 'yyyy-mm-dd' when it is that day's own puzzle. */
function dayLevel(no, date) {
  let k = no - 1,
    t = 0;
  while (k >= BANK[t].length) k -= BANK[t++].length;
  const [par, X, Z, sq, hero, cat, crates, plate, gate] = BANK[t][k].split(' '),
    n = X * Z,
    put = {};
  const add = (c, ch) => {
    if (c && c !== '-') put[c] = (put[c] || '') + ch;
  };
  add(hero, 'H');
  add(cat, 'K');
  if (crates !== '-') crates.split(',').forEach(c => add(c, 'o'));
  add(plate, 'a');
  add(gate, 'A');
  const code = ch => {
    const c = ch.charCodeAt(0);
    return c >= 97 ? c - 97 : c >= 65 ? c - 65 + 26 : c - 48 + 52;
  };
  const maps = [0, 1, 2, 3].map(w => {
    const rows = [];
    for (let z = 0; z < Z; z++) {
      const r = [];
      for (let x = 0; x < X; x++) {
        const i = x + X * z;
        r.push(SQUARES[code(sq[i])].split(' ')[w] + (put[i + n * w] || ''));
      }
      rows.push(r.join(' '));
    }
    return rows.join('\n');
  });
  return {
    id: 'day',
    no,
    date: date || '',
    get name() {
      return date ? hebrewDate(new Date(date + 'T12:00')) : TXT.puzzle(no);
    },
    maps,
    par: +par,
    get words() {
      return { start: [date ? TXT.week[t] : TXT.puzzleStart(no, BANK_N, t + 1)], end: (date ? TXT.dayEnd : TXT.moreEnd)[no % 3] };
    },
  };
}
const localDate = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function todayLevel() {
  const d = new Date(),
    t = d.getDay(),
    days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  let no = 1;
  for (let i = 0; i < t; i++) no += BANK[i].length;
  return dayLevel(no + (Math.floor(days / 7) % BANK[t].length), localDate(d));
}
/* after today's: any one you have not solved yet, not too far from today's level */
function anotherDay() {
  const done = Save.d.bank || {},
    free = [];
  for (let n = 1; n <= BANK_N; n++) if (!done[n]) free.push(n);
  return dayLevel(free.length ? free[(Math.random() * free.length) | 0] : 1 + ((Math.random() * BANK_N) | 0));
}
const letters = n => {
  const a = n === 15 ? 'טו' : n === 16 ? 'טז' : ['', 'י', 'כ', 'ל'][(n / 10) | 0] + ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'][n % 10];
  return a.length === 1 ? a + '׳' : a.slice(0, -1) + '״' + a.slice(-1);
};
/* A day in the Hebrew calendar, as the browser knows it. The names it gives, and the months of this game. */
const HEBREW = {
  תשרי: 'tishrei',
  חשוון: 'cheshvan',
  חשון: 'cheshvan',
  מרחשוון: 'cheshvan',
  כסלו: 'kislev',
  טבת: 'tevet',
  שבט: 'shvat',
  אדר: 'adar',
  אדרא: 'adara',
  אדרב: 'adarb',
  ניסן: 'nisan',
  אייר: 'iyar',
  סיוון: 'sivan',
  סיון: 'sivan',
  תמוז: 'tammuz',
  אב: 'av',
  אלול: 'elul',
};
function hebrewDay(d) {
  try {
    const p = new Intl.DateTimeFormat('he-u-ca-hebrew-nu-latn', { day: 'numeric', month: 'long' }).formatToParts(d),
      g = k => (p.find(q => q.type === k) || {}).value,
      day = parseInt(g('day'), 10),
      month = HEBREW[g('month').replace(/[׳'"״\s]/g, '')];
    if (day > 0 && month) return { day, month };
  } catch (e) {}
  return null;
}
function hebrewDate(d) {
  const h = hebrewDay(d);
  return h ? TXT.date(h.day, TXT.months[h.month]) : d.getDate() + '.' + (d.getMonth() + 1);
}
