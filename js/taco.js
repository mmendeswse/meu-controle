/**
 * taco.js
 * -----------------------------------------------------------------------
 * Alimentos que o app já conhece, sem internet: 733 itens por 100 g.
 *
 * Fonte: TACO — Tabela Brasileira de Composição de Alimentos, 4ª edição
 * revisada e ampliada, NEPA/UNICAMP, 2011 (reprodução permitida desde que
 * citada a fonte). Os itens com código "u" não têm valor na TACO e vêm do
 * USDA FoodData Central (SR Legacy, domínio público). Os de código "r" são pratos
 * calculados pela receita mais comum com esses mesmos valores. Alguns nomes foram
 * simplificados.
 *
 * As medidas caseiras (1 concha, 1 fatia, 1 unidade…) são APROXIMADAS:
 * servem para não precisar pesar. Quem pesa informa em gramas.
 *
 * Linha: código | nome | categoria | kcal | proteína | carbo | gordura |
 * fibra | medidas em gramas (colher = de sopa, colherc = de chá)
 * -----------------------------------------------------------------------
 */
(function (global) {
  "use strict";

  const BRUTO = `1|Arroz integral, cozido|C|124|2.6|25.8|1|2.7|colher:25,escumadeira:85,xicara:150
2|Arroz integral, cru|C|360|7.3|77.5|1.9|4.8
3|Arroz branco, cozido|C|128|2.5|28.1|0.2|1.6|colher:25,escumadeira:85,xicara:150
4|Arroz branco, cru|C|358|7.2|78.8|0.3|1.6
5|Arroz branco tipo 2, cozido|C|130|2.6|28.2|0.4|1.1|colher:25,escumadeira:85,xicara:150
6|Arroz branco tipo 2, cru|C|358|7.2|78.9|0.3|1.7
7|Aveia em flocos|C|394|13.9|66.6|8.5|9.1|colher:15,xicara:80
8|Biscoito maisena|C|443|8.1|75.2|12|2.1|un:6
9|Biscoito recheado de chocolate|C|472|6.4|70.5|19.6|3|un:13
10|Biscoito recheado de morango|C|471|5.7|71|19.6|1.5|un:13
11|Biscoito wafer de chocolate|C|502|5.6|67.5|24.7|1.8|un:9
12|Biscoito wafer de morango|C|513|4.5|67.4|26.4|0.8|un:9
13|Biscoito cream cracker|C|432|10.1|68.7|14.4|2.5|un:6
14|Mistura para bolo|C|419|6.2|84.7|6.1|1.7
15|Bolo de aipim|C|324|4.4|47.9|12.7|0.7|fatia:60,pedaco:60
16|Bolo de chocolate|C|410|6.2|54.7|18.5|1.4|fatia:60,pedaco:60
17|Bolo de coco|C|333|5.7|52.3|11.3|1.1|fatia:60,pedaco:60
18|Bolo de milho|C|311|4.8|45.1|12.4|0.7|fatia:60,pedaco:60
19|Canjica branca, crua|C|358|7.2|78.1|1|5.5
20|Canjica com leite|C|112|2.4|23.6|1.2|1.2|concha:120
21|Flocos de milho, com sal|C|370|7.3|80.8|1.6|5.3
22|Flocos de milho, sem sal|C|363|6.9|80.4|1.2|1.8
23|Cereais, mingau, milho, infantil|C|394|6.4|87.3|1.1|3.2
24|Cereais, mistura para vitamina, trigo, cevada e aveia|C|381|8.9|81.6|2.1|5
25|Cereal matinal de milho|C|365|7.2|83.8|1|4.1
26|Cereal matinal de milho, com açúcar|C|377|4.7|88.8|0.7|2.1
27|Creme de arroz, pó|C|386|7|83.9|1.2|1.1
28|Creme de milho, pó|C|333|4.8|86.1|1.6|3.7
29|Curau de milho verde|C|78|2.4|13.9|1.6|0.5
30|Mistura para curau|C|402|2.2|79.8|13.4|2.5
31|Farinha de arroz, enriquecida|C|363|1.3|85.5|0.3|0.6
32|Farinha de centeio integral|C|336|12.5|73.3|1.8|15.5
33|Farinha de milho, amarela|C|351|7.2|79.1|1.5|5.5
34|Farinha de rosca|C|371|11.4|75.8|1.5|4.8
35|Farinha de trigo|C|360|9.8|75.1|1.4|2.3
36|Farinha láctea|C|415|11.9|77.8|5.8|1.9
37|Lasanha (massa), cozida|C|164|5.8|32.5|1.2|1.6|pedaco:150
38|Lasanha (massa), crua|C|220|7|45.1|1.3|1.6
39|Macarrão instantâneo|C|436|8.8|62.4|17.2|5.6|pacote:80,un:80
40|Macarrão, cru|C|371|10|77.9|1.3|2.9
41|Macarrão com ovos, cru|C|371|10.3|76.6|2|2.3
42|Amido de milho|C|361|0.6|87.1|0|0.7
43|Fubá|C|353|7.2|78.9|1.9|4.7
44|Milho verde, cru|C|138|6.6|28.6|0.6|3.9
45|Milho verde em conserva|C|98|3.2|17.1|2.4|4.6|colher:24,lata:170
46|Mingau tradicional, pó|C|373|0.6|89.3|0.4|0.9
47|Pamonha, barra para cozimento, pré-cozida|C|171|2.6|30.7|4.8|2.4
48|Pão de forma de aveia|C|343|12.4|59.6|5.7|6|fatia:25,un:25
49|Pão de soja|C|309|11.3|56.5|3.6|5.7
50|Pão de forma de glúten|C|253|12|44.1|2.7|2.5|fatia:25,un:25
51|Pão de forma de milho|C|292|8.3|56.4|3.1|4.3|fatia:25,un:25
52|Pão de forma integral|C|253|9.4|49.9|3.7|6.9|fatia:25,un:25
53|Pão francês|C|300|8|58.6|3.1|2.3|un:50
54|Pão sovado|C|311|8.4|61.5|2.8|2.4
55|Pastel de carne, cru|C|289|10.7|42|8.8|1
56|Pastel de carne, frito|C|388|10.1|43.8|20.1|1|un:80
57|Pastel de queijo, cru|C|308|9.9|45.9|9.6|1.1
58|Pastel de queijo, frito|C|422|8.7|48.1|22.7|0.9|un:80
59|Pastel, massa, crua|C|310|6.9|57.4|5.5|1.4
60|Pastel, massa, frita|C|570|6|49.3|40.9|1.3
61|Pipoca com óleo, sem sal|C|448|9.9|70.3|15.9|14.3|xicara:15
62|Polenta|C|103|2.3|23.3|0.3|2.4|fatia:80,colher:35
63|Torrada de pão francês|C|377|10.5|74.6|3.3|3.4|un:10,fatia:10
64|Abóbora cabotian, cozida|L|48|1.4|10.8|0.7|2.5|colher:36
65|Abóbora cabotian, crua|L|39|1.7|8.4|0.5|2.2
66|Abóbora menina brasileira, crua|L|14|0.6|3.3|0|1.2
67|Abóbora moranga, crua|L|12|1|2.7|0.1|1.7
68|Abóbora moranga, refogada|L|29|0.4|6|0.8|1.5|colher:36
69|Abóbora pescoço, crua|L|24|0.7|6.1|0.1|2.3
70|Abobrinha italiana, cozida|L|15|1.1|3|0.2|1.6|colher:30
71|Abobrinha italiana, crua|L|19|1.1|4.3|0.1|1.4
72|Abobrinha italiana, refogada|L|24|1.1|4.2|0.8|1.4|colher:30
73|Abobrinha paulista, crua|L|31|0.6|7.9|0.1|2.6
74|Acelga, crua|V|21|1.4|4.6|0.1|1.1
75|Agrião, cru|V|17|2.7|2.3|0.2|2.1|folha:3
76|Aipo, cru|V|19|0.8|4.3|0.1|1
77|Alface americana, crua|V|9|0.6|1.7|0.1|1|folha:8
78|Alface crespa, crua|V|11|1.3|1.7|0.2|1.8|folha:8
79|Alface lisa, crua|V|14|1.7|2.4|0.1|2.3|folha:8
80|Alface roxa, crua|V|13|0.9|2.5|0.2|2|folha:8
81|Alfavaca, crua|V|29|2.7|5.2|0.5|4.1
82|Alho, cru|L|113|7|23.9|0.2|4.3
83|Alho-poró, cru|V|32|1.4|6.9|0.1|2.5
84|Almeirão, cru|V|18|1.8|3.3|0.2|2.6
85|Almeirão, refogado|V|65|1.7|5.7|4.8|3.4
86|Batata-baroa (mandioquinha), cozida|C|80|0.9|18.9|0.2|1.8|colher:35
87|Batata-baroa (mandioquinha), crua|C|101|1|24|0.2|2.1
88|Batata-doce, cozida|C|77|0.6|18.4|0.1|2.2|un:150,fatia:40,colher:40
89|Batata-doce, crua|C|118|1.3|28.2|0.1|2.6
90|Batata chips|C|543|5.6|51.2|36.6|2.5|pacote:45,punhado:20
91|Batata inglesa, cozida|C|52|1.2|11.9|0|1.3|un:140,colher:30
92|Batata inglesa, crua|C|64|1.8|14.7|0|1.2
93|Batata inglesa, frita|C|267|5|35.6|13.1|8.1|colher:25,punhado:50
94|Batata inglesa, sauté|C|68|1.3|14.1|0.9|1.4
95|Berinjela, cozida|L|19|0.7|4.5|0.1|2.5|colher:25,fatia:25
96|Berinjela, crua|L|20|1.2|4.4|0.1|2.9
97|Beterraba, cozida|L|32|1.3|7.2|0.1|1.9|fatia:12,colher:20
98|Beterraba, crua|L|49|1.9|11.1|0.1|3.4
99|Biscoito de polvilho doce|C|438|1.3|80.5|12.2|1.2
100|Brócolis, cozido|L|25|2.1|4.4|0.5|3.4|colher:15,ramo:20
101|Brócolis, cru|L|25|3.6|4|0.3|2.9
102|Cará, cozido|C|78|1.5|18.9|0.1|2.6|fatia:45,pedaco:60
103|Cará, cru|C|96|2.3|23|0.1|7.3
104|Caruru, cru|V|34|3.2|6|0.6|4.5
105|Catalonha, crua|V|24|1.9|4.8|0.3|2
106|Catalonha, refogada|V|63|2|4.8|4.8|3.7
107|Cebola, crua|L|39|1.7|8.9|0.1|2.2|un:100,fatia:10
108|Cebolinha, crua|V|20|1.9|3.4|0.4|3.6
109|Cenoura, cozida|L|30|0.8|6.7|0.2|2.6|colher:25
110|Cenoura, crua|L|34|1.3|7.7|0.2|3.2|un:80,colher:12
111|Chicória, crua|V|14|1.1|2.9|0.1|2.2
112|Chuchu, cozido|L|19|0.4|4.8|0|1|colher:20
113|Chuchu, cru|L|17|0.7|4.1|0.1|1.3
114|Coentro, folhas desidratadas|V|309|20.9|48|10.4|37.3
115|Couve manteiga, crua|V|27|2.9|4.3|0.5|3.1
116|Couve manteiga, refogada|V|90|1.7|8.7|6.6|5.7|colher:20
117|Couve-flor, crua|L|23|1.9|4.5|0.2|2.4
118|Couve-flor, cozida|L|19|1.2|3.9|0.3|2.1|colher:25,ramo:30
119|Espinafre, cru|V|16|2|2.6|0.2|2.1
120|Espinafre, refogado|V|67|2.7|4.2|5.4|2.5|colher:25
121|Farinha de mandioca, crua|C|361|1.6|87.9|0.3|6.4|colher:16
122|Farinha de mandioca, torrada|C|365|1.2|89.2|0.3|6.5|colher:16
123|Farinha de puba|C|360|1.6|87.3|0.5|4.2
124|Fécula de mandioca|C|331|0.5|81.1|0.3|0.6
125|Broto de feijão, cru|V|39|4.2|7.8|0.1|2
126|Inhame, cru|C|97|2.1|23.2|0.2|1.7
127|Jiló, cru|L|27|1.4|6.2|0.2|4.8
128|Jurubeba, crua|L|126|4.4|23.1|3.9|23.9
129|Mandioca (aipim), cozida|C|125|0.6|30.1|0.3|1.6|pedaco:75,colher:30
130|Mandioca (aipim), crua|C|151|1.1|36.2|0.3|1.9
131|Farofa temperada|C|406|2.1|80.3|9.1|7.8|colher:15
132|Mandioca (aipim), frita|C|300|1.4|50.3|11.2|1.9|pedaco:50
133|Manjericão, cru|V|21|2|3.6|0.4|3.3
134|Maxixe, cru|L|14|1.4|2.7|0.1|2.2
135|Mostarda, folha, crua|V|18|2.1|3.2|0.2|1.9
136|Nhoque de batata, cozido|C|181|5.9|36.8|1.9|1.8|escumadeira:100,colher:35
137|Nabo, cru|L|18|1.2|4.1|0.1|2.6
138|Palmito juçara, em conserva|L|23|1.8|4.3|0.4|3.2|un:80
139|Palmito pupunha, em conserva|L|29|2.5|5.5|0.5|2.6|un:80
140|Pão de queijo, assado|C|363|5.1|34.2|24.6|0.6|un:40
141|Pão de queijo, cru|C|295|3.6|38.5|14|1
142|Pepino, cru|L|10|0.9|2|0|1.1|un:150,fatia:5
143|Pimentão amarelo, cru|L|28|1.2|6|0.4|1.9
144|Pimentão verde, cru|L|21|1.1|4.9|0.2|2.6
145|Pimentão vermelho, cru|L|23|1|5.5|0.1|1.6
146|Polvilho doce|C|351|0.4|86.8|0|0.2
147|Quiabo, cru|L|30|1.9|6.4|0.3|4.6
148|Rabanete, cru|L|14|1.4|2.7|0.1|2.2
149|Repolho branco, cru|V|17|0.9|3.9|0.1|1.9|colher:10
150|Repolho roxo, cru|V|31|1.9|7.2|0.1|2|colher:10
151|Repolho roxo, refogado|V|42|1.8|7.6|1.2|1.8
152|Rúcula, crua|V|13|1.8|2.2|0.1|1.7|folha:3
153|Salsa, crua|V|33|3.3|5.7|0.6|1.9
154|Seleta de legumes em conserva|L|57|3.4|12.7|0.4|3.1
155|Serralha, crua|V|30|2.7|4.9|0.7|3.5
156|Taioba, crua|V|34|2.9|5.4|0.9|4.5
157|Tomate, com semente|L|15|1.1|3.1|0.2|1.2|un:100,fatia:15
158|Extrato de tomate|L|61|2.4|15|0.2|2.8|colher:20
159|Molho de tomate industrializado|L|38|1.4|7.7|0.9|3.1|colher:20
160|Purê de tomate|L|28|1.4|6.9|0|1|colher:20
161|Tomate para salada|L|21|0.8|5.1|0|2.3|un:100,fatia:15
162|Vagem, crua|L|25|1.8|5.3|0.2|2.4
163|Abacate|F|96|1.2|6|8.4|6.3|un:400,colher:45,metade:200
164|Abacaxi|F|48|0.9|12.3|0.1|1|fatia:75
165|Polpa de abacaxi congelada|F|31|0.5|7.8|0.1|0.3|polpa:100,un:100
166|Abiu|F|62|0.8|14.9|0.7|1.7
167|Polpa de açaí, com xarope de guaraná e glucose|F|110|0.7|21.5|3.7|1.7|pote:200,copo:200,polpa:100
168|Polpa de açaí congelada|F|58|0.8|6.2|3.9|2.6|pote:200,copo:200,polpa:100
169|Acerola|F|33|0.9|8|0.2|1.5
170|Polpa de acerola congelada|F|22|0.6|5.5|0|0.7|polpa:100,un:100
171|Ameixa em calda (lata)|F|183|0.4|46.9|0|0.5
172|Ameixa|F|53|0.8|13.9|0|2.4|un:35
173|Ameixa em calda, drenada|F|177|1|47.7|0.3|4.5
174|Atemóia|F|97|1|25.3|0.3|2.1
175|Banana-da-terra|F|128|1.4|33.7|0.2|1.5|un:100
176|Bananada|F|280|2.2|75.7|0.1|3.8
177|Banana-figo|F|105|1.1|27.8|0.1|2.8
178|Banana-maçã|F|87|1.8|22.3|0.1|2.6|un:70
179|Banana-nanica|F|92|1.4|23.8|0.1|1.9|un:90
180|Banana-ouro|F|112|1.5|29.3|0.2|2|un:40
181|Banana-pacova|F|78|1.2|20.3|0.1|2
182|Banana-prata|F|98|1.3|26|0.1|2|un:70
183|Cacau|F|74|1|19.4|0.1|2.2
184|Cajá-manga|F|46|1.3|11.4|0|2.6
185|Polpa de cajá congelada|F|26|0.6|6.4|0.2|1.4|polpa:100,un:100
186|Caju|F|43|1|10.3|0.3|1.7
187|Polpa de caju congelada|F|37|0.5|9.4|0.2|0.8|polpa:100,un:100
188|Suco de caju concentrado|F|45|0.4|10.7|0.2|0.6
189|Caqui chocolate|F|71|0.4|19.3|0.1|6.5|un:110
190|Carambola|F|46|0.9|11.5|0.2|2
191|Ciriguela|F|76|1.4|18.9|0.4|3.9
192|Cupuaçu|F|49|1.2|10.4|1|3.1
193|Polpa de cupuaçu congelada|F|49|0.8|11.4|0.6|1.6|polpa:100,un:100
194|Figo|F|41|1|10.2|0.2|1.8
195|Figo enlatado, em calda|F|184|0.6|50.3|0.2|2
196|Fruta-pão|F|67|1.1|17.2|0.2|5.5
197|Goiaba branca, com casca|F|52|0.9|12.4|0.5|6.3|un:150
198|Goiabada|F|269|0.6|74.1|0|3.7|fatia:30
199|Goiabada cascão|F|286|0.4|78.7|0.1|4.4|fatia:30
200|Goiaba vermelha, com casca|F|54|1.1|13|0.4|6.2|un:150
201|Graviola|F|62|0.8|15.8|0.2|1.9
202|Polpa de graviola congelada|F|38|0.6|9.8|0.1|1.2|polpa:100,un:100
203|Jabuticaba|F|58|0.6|15.3|0.1|2.3
204|Jaca|F|88|1.4|22.5|0.3|2.4
205|Jambo|F|27|0.9|6.5|0.1|5.1
206|Jamelão|F|41|0.5|10.6|0.1|1.8
207|Kiwi|F|51|1.3|11.5|0.6|2.7|un:76
208|Laranja-baía|F|45|1|11.5|0.1|1.1|un:140
209|Suco de laranja-baía|F|37|0.7|8.7|0|0|copo:200
210|Laranja-da-terra|F|51|1.1|12.9|0.2|4
211|Suco de laranja-da-terra|F|41|0.7|9.6|0.1|1|copo:200
212|Laranja-lima|F|46|1.1|11.5|0.1|1.8|un:140
213|Suco de laranja-lima|F|39|0.7|9.2|0.1|0.4|copo:200
214|Laranja-pera|F|37|1|8.9|0.1|0.8|un:140
215|Suco de laranja-pera|F|33|0.7|7.6|0.1|0|copo:200
216|Laranja-valência|F|46|0.8|11.7|0.2|1.7|un:140
217|Suco de laranja-valência|F|36|0.5|8.6|0.1|0.4|copo:200
218|Suco de limão-cravo|F|14|0.3|5.2|0|0|colher:15
219|Suco de limão-galego|F|22|0.6|7.3|0.1|0|colher:15
220|Limão-taiti|F|32|0.9|11.1|0.1|1.2
221|Maçã argentina, com casca|F|63|0.2|16.6|0.2|2|un:130
222|Maçã fuji, com casca|F|56|0.3|15.2|0|1.3|un:130
223|Macaúba|F|404|2.1|13.9|40.7|13.4
224|Doce de mamão em calda|F|196|0.2|54|0.1|1.3
225|Mamão formosa|F|45|0.8|11.6|0.1|1.8|fatia:170
226|Mamão papaia|F|40|0.5|10.4|0.1|1|un:270,metade:135
227|Doce de mamão verde em calda|F|209|0.3|57.6|0.1|1.2
228|Manga Haden|F|64|0.4|16.7|0.3|1.6|un:200
229|Manga Palmer|F|72|0.4|19.4|0.2|1.6|un:200
230|Polpa de manga congelada|F|48|0.4|12.5|0.2|1.1|polpa:100,un:100
231|Manga Tommy Atkins|F|51|0.9|12.8|0.2|2.1|un:200
232|Maracujá|F|68|2|12.3|2.1|1.1
233|Polpa de maracujá congelada|F|39|0.8|9.6|0.2|0.5|polpa:100,un:100
234|Suco de maracujá concentrado|F|42|0.8|9.6|0.2|0.4
235|Melancia|F|33|0.9|8.1|0|0.1|fatia:200
236|Melão|F|29|0.7|7.5|0|0.3|fatia:90
237|Mexerica Murcote|F|58|0.9|14.9|0.1|3.1|un:135
238|Mexerica Rio|F|37|0.7|9.3|0.1|2.7|un:135
239|Morango|F|30|0.9|6.8|0.3|1.7|un:12
240|Nêspera|F|43|0.3|11.5|0|3
241|Pequi|F|205|2.3|13|18|19
242|Pera Park|F|61|0.2|16.1|0.2|3|un:120
243|Pera Williams|F|53|0.6|14|0.1|3|un:120
244|Pêssego Aurora|F|36|0.8|9.3|0|1.4|un:70
245|Pêssego enlatado, em calda|F|63|0.7|16.9|0|1
246|Pinha|F|88|1.5|22.4|0.3|3.4
247|Pitanga|F|41|0.9|10.2|0.2|3.2
248|Polpa de pitanga congelada|F|19|0.3|4.8|0.1|0.7|polpa:100,un:100
249|Romã|F|56|0.4|15.1|0|0.4
250|Tamarindo|F|276|3.2|72.5|0.5|6.4
251|Tangerina poncã|F|38|0.8|9.6|0.1|0.9|un:135
252|Suco de tangerina poncã|F|36|0.5|8.8|0|0|copo:200
253|Tucumã|F|262|2.1|26.5|19.1|12.7
254|Umbu|F|37|0.8|9.4|0|2
255|Polpa de umbu congelada|F|34|0.5|8.8|0.1|1.3|polpa:100,un:100
256|Uva Itália|F|53|0.7|13.6|0.2|0.9|un:8,cacho:170
257|Uva Rubi|F|49|0.6|12.7|0.2|0.9|un:8,cacho:170
258|Suco de uva concentrado|F|58|0|14.7|0|0.2
259|Azeite de dendê|O|884|||100||colher:13,colherc:5,fio:5
260|Azeite de oliva, extra virgem|O|884|||100||colher:13,colherc:5,fio:5
261|Manteiga, com sal|O|726|0.4|0.1|82.4||colher:12,colherc:5
262|Manteiga, sem sal|O|758|0.4|0|86||colher:12,colherc:5
263|Margarina, com óleo hidrogenado, com sal (65% de lipídeos)|O|596|0|0|67.4||colher:12,colherc:5
264|Margarina, com óleo hidrogenado, sem sal (80% de lipídeos)|O|723|0|0|81.7||colher:12,colherc:5
265|Margarina, com óleo interesterificado, com sal (65% de lipídeos)|O|594|0|0|67.2||colher:12,colherc:5
266|Margarina, com óleo interesterificado, sem sal (65% de lipídeos)|O|593|0|0|67.1||colher:12,colherc:5
267|Óleo de babaçu|O|884|||100||colher:13,colherc:5,fio:5
268|Óleo de canola|O|884|||100||colher:13,colherc:5,fio:5
269|Óleo de girassol|O|884|||100||colher:13,colherc:5,fio:5
270|Óleo de milho|O|884|||100||colher:13,colherc:5,fio:5
271|Óleo de pequi|O|884|||100|
272|Óleo de soja|O|884|||100||colher:13,colherc:5,fio:5
273|Abadejo, filé, congelado, assado|P|112|23.5|0|1.2||un:120,file:120
274|Abadejo, filé, congelado, cozido|P|91|19.3|0|0.9|
275|Abadejo, filé, congelado, cru|P|59|13.1|0|0.4|
276|Abadejo, filé, congelado, grelhado|P|130|27.6|0|1.3||un:120,file:120
277|Atum em óleo (lata)|P|166|26.2|0|6||lata:120,colher:16
278|Atum, fresco, cru|P|118|25.7|0|0.9|
279|Bacalhau, salgado, cru|P|136|29|0|1.3|
280|Bacalhau, salgado, refogado|P|140|24|1.2|3.6|
281|Cação, posta, com farinha de trigo, frita|P|208|25|3.1|10|0.5
282|Cação, posta, cozida|P|116|25.6|0|0.7|
283|Cação, posta, crua|P|83|17.9|0|0.8|
284|Camarão, Rio Grande, grande, cozido|P|90|19|0|1||un:10
285|Camarão, Rio Grande, grande, cru|P|47|10|0|0.5|
286|Camarão, Sete Barbas, sem cabeça, com casca, frito|P|231|18.4|2.9|15.6|
287|Caranguejo, cozido|P|83|18.5|0|0.4|
288|Corimba, cru|P|128|17.4|0|6|
289|Corimbatá, assado|P|261|19.9|0|19.6|
290|Corimbatá, cozido|P|239|20.1|0|16.9|
291|Corvina de água doce, crua|P|101|18.9|0|2.2|
292|Corvina do mar, crua|P|94|18.6|0|1.6|
293|Corvina grande, assada|P|147|26.8|0|3.6|
294|Corvina grande, cozida|P|100|23.4|0|2.6|
295|Dourada de água doce, fresca|P|131|18.8|0|5.6|
296|Lambari, congelado, cru|P|131|16.8|0|6.5|
297|Lambari, congelado, frito|P|327|28.4|0|22.8|
298|Lambari, fresco, cru|P|152|15.7|0|9.4|
299|Manjuba, com farinha de trigo, frita|P|344|23.5|10.2|22.6|0.4
300|Manjuba, frita|P|349|30.1|0|24.5|
301|Merluza, filé, assado|P|122|26.6|0|0.9||un:120,file:120
302|Merluza, filé, cru|P|89|16.6|0|2|
303|Merluza, filé, frito|P|192|26.9|0|8.5||un:120,file:120
304|Pescada, branca, crua|P|111|16.3|0|4.6|
305|Pescada, branca, frita|P|223|27.4|0|11.8||un:120,file:120
306|Pescada, filé, com farinha de trigo, frito|P|283|21.4|5|19.1|0|un:120,file:120
307|Pescada, filé, cru|P|107|16.7|0|4|
308|Pescada, filé, frito|P|154|28.6|0|3.6||un:120,file:120
309|Pescada, filé, molho escabeche|P|142|11.8|5|8|0.8
310|Pescadinha, crua|P|76|15.5|0|1.1|
311|Pintado, assado|P|192|36.5|0|4|
312|Pintado, cru|P|91|18.6|0|1.3|
313|Pintado, grelhado|P|152|30.8|0|2.3||un:120,file:120
314|Porquinho, cru|P|93|20.5|0|0.6|
315|Salmão, filé, com pele, fresco, grelhado|P|229|23.9|0|14||un:120,file:120
316|Salmão, sem pele, fresco, cru|P|170|19.3|0|9.7|
317|Salmão, sem pele, fresco, grelhado|P|243|26.1|0|14.5||un:120,file:120
318|Sardinha, assada|P|164|32.2|0|3||un:33
319|Sardinha em óleo (lata)|P|285|15.9|0|24||lata:84,un:28
320|Sardinha, frita|P|257|33.4|0|12.7||un:33
321|Sardinha, inteira, crua|P|114|21.1|0|2.7|
322|Tucunaré, filé, congelado, cru|P|88|18|0|1.2|
323|Apresuntado|P|129|13.5|2.9|6.7||fatia:15
324|Caldo de carne, tablete|P|241|7.8|15.1|16.6|0.6
325|Caldo de galinha, tablete|P|251|6.3|10.6|20.4|11.8
326|Carne moída (acém), cozida|P|212|26.7|0|10.9||colher:25
327|Carne moída (acém), crua|P|137|19.4|0|5.9|
328|Acém (carne bovina), sem gordura, cozido|P|215|27.3|0|10.9||pedaco:50,colher:30,fatia:50
329|Acém (carne bovina), sem gordura, cru|P|144|20.8|0|6.1|
330|Almôndegas (carne bovina), cruas|P|189|12.3|9.8|11.2|
331|Almôndegas (carne bovina), fritas|P|272|18.2|14.3|15.8||un:30
332|Bucho bovino, cozido|P|133|21.6|0|4.5|
333|Bucho bovino, cru|P|137|20.5|0|5.5|
334|Capa de contra-filé (carne bovina), com gordura, crua|P|217|19.2|0|15|
335|Capa de contra-filé (carne bovina), com gordura, grelhada|P|312|30.7|0|20||un:100,bife:100,fatia:50
336|Capa de contra-filé (carne bovina), sem gordura, crua|P|131|21.5|0|4.3|
337|Capa de contra-filé (carne bovina), sem gordura, grelhada|P|239|35.1|0|10||un:100,bife:100,fatia:50
338|Charque (carne bovina), cozido|P|263|36.4|0|11.9||colher:20
339|Charque (carne bovina), cru|P|249|22.7|0|16.8|
340|Contra-filé (carne bovina) à milanesa|P|352|20.6|12.2|24|0.4|un:100,bife:100,fatia:50
341|Contra-filé de costela (carne bovina), cru|P|202|19.8|0|13.1|
342|Contra-filé de costela (carne bovina), grelhado|P|275|29.9|0|16.3||un:100,bife:100,fatia:50
343|Contra-filé (carne bovina), com gordura, cru|P|206|21.2|0|12.8|
344|Contra-filé (carne bovina), com gordura, grelhado|P|278|32.4|0|15.5||un:100,bife:100,fatia:50
345|Contra-filé (carne bovina), sem gordura, cru|P|157|24|0|6|
346|Contra-filé (carne bovina), sem gordura, grelhado|P|194|35.9|0|4.5||un:100,bife:100,fatia:50
347|Costela bovina, assada|P|373|28.8|0|27.7||pedaco:60
348|Costela bovina, crua|P|358|16.7|0|31.8|
349|Coxão duro (carne bovina), sem gordura, cozido|P|217|31.9|0|8.9||pedaco:50,colher:30,fatia:50
350|Coxão duro (carne bovina), sem gordura, cru|P|148|21.5|0|6.2|
351|Coxão mole (carne bovina), sem gordura, cozido|P|219|32.4|0|8.9||pedaco:50,colher:30,fatia:50
352|Coxão mole (carne bovina), sem gordura, cru|P|169|21.2|0|8.7|
353|Cupim bovino, assado|P|330|28.6|0|23||pedaco:60
354|Cupim bovino, cru|P|221|19.5|0|15.3|
355|Fígado bovino, cru|P|141|20.7|1.1|5.4|
356|Fígado bovino, grelhado|P|225|29.9|4.2|9||un:100,bife:100,fatia:50
357|Filé mignon (carne bovina), sem gordura, cru|P|143|21.6|0|5.6|
358|Filé mignon (carne bovina), sem gordura, grelhado|P|220|32.8|0|8.8||un:100,bife:100,fatia:50
359|Flanco (carne bovina), sem gordura, cozido|P|196|29.4|0|7.8|
360|Flanco (carne bovina), sem gordura, cru|P|141|20|0|6.2|
361|Fraldinha (carne bovina), com gordura, cozida|P|338|24.2|0|26||pedaco:50,colher:30,fatia:50
362|Fraldinha (carne bovina), com gordura, crua|P|221|17.6|0|16.1|
363|Lagarto bovino, cozido|P|222|32.9|0|9.1||pedaco:50,colher:30,fatia:50
364|Lagarto bovino, cru|P|135|20.5|0|5.2|
365|Língua bovina, cozida|P|315|21.4|0|24.8|
366|Língua bovina, crua|P|215|17.1|0|15.8|
367|Maminha (carne bovina), crua|P|153|20.9|0|7|
368|Maminha (carne bovina), grelhada|P|153|30.7|0|2.4||un:100,bife:100,fatia:50
369|Miolo de alcatra (carne bovina), sem gordura, cru|P|163|21.6|0|7.8|
370|Miolo de alcatra (carne bovina), sem gordura, grelhado|P|241|31.9|0|11.6||un:100,bife:100,fatia:50
371|Músculo bovino, sem gordura, cozido|P|194|31.2|0|6.7||pedaco:50,colher:30,fatia:50
372|Músculo bovino, sem gordura, cru|P|142|21.6|0|5.5|
373|Paleta (carne bovina), com gordura, crua|P|159|21.4|0|7.5|
374|Paleta (carne bovina), sem gordura, cozida|P|194|29.7|0|7.4||pedaco:50,colher:30,fatia:50
375|Paleta (carne bovina), sem gordura, crua|P|141|21|0|5.7|
376|Patinho (carne bovina), sem gordura, cru|P|133|21.7|0|4.5|
377|Patinho (carne bovina), sem gordura, grelhado|P|219|35.9|0|7.3||un:100,bife:100,fatia:50
378|Peito bovino, sem gordura, cozido|P|338|22.2|0|27||pedaco:50,colher:30,fatia:50
379|Peito bovino, sem gordura, cru|P|259|17.6|0|20.4|
380|Picanha (carne bovina), com gordura, crua|P|213|18.8|0|14.7|
381|Picanha (carne bovina), com gordura, grelhada|P|289|26.4|0|19.5||un:100,bife:100,fatia:50
382|Picanha (carne bovina), sem gordura, crua|P|134|21.3|0|4.7|
383|Picanha (carne bovina), sem gordura, grelhada|P|238|31.9|0|11.3||un:100,bife:100,fatia:50
384|Carne-seca, cozida|P|313|26.9|0|21.9||colher:20
385|Carne-seca, crua|P|313|19.7|0|25.4|
386|Coxinha de frango|P|283|9.6|34.5|11.8|5|un:100
387|Croquete de carne, cru|P|246|12|13.9|15.6|
388|Croquete de carne, frito|P|347|16.9|18.1|22.7||un:25
389|Empada de frango|P|358|6.9|47.5|15.6|2.2|un:55
390|Empada de frango, crua|P|377|7.3|35.5|22.9|2.2
391|Asa de frango, com pele, crua|P|213|18.1|0|15.1|
392|Frango, caipira, inteiro, com pele, cozido|P|243|23.9|0|15.6|
393|Frango, caipira, inteiro, sem pele, cozido|P|196|29.6|0|7.7|
394|Coração de frango, cru|P|222|12.6|0|18.6|
395|Coração de frango, grelhado|P|207|22.4|0.6|12.1||un:7
396|Coxa de frango, com pele, assada|P|215|28.5|0.1|10.4||un:45
397|Coxa de frango, com pele, crua|P|161|17.1|0|9.8|
398|Coxa de frango, sem pele, cozida|P|167|26.9|0|5.8||un:45
399|Coxa de frango, sem pele, crua|P|120|17.8|0|4.9|
400|Fígado de frango, cru|P|106|17.6|0|3.5|
401|Filé de frango à milanesa|P|221|28.5|7.5|7.8|1.1|un:120,file:120
402|Frango, inteiro, com pele, cru|P|226|16.4|0|17.3|
403|Frango, inteiro, sem pele, assado|P|187|28|0|7.5|
404|Frango, inteiro, sem pele, cozido|P|170|25|0|7.1|
405|Frango, inteiro, sem pele, cru|P|129|20.6|0|4.6|
406|Peito de frango, com pele, assado|P|212|33.4|0|7.6||un:100,file:100,colher:20
407|Peito de frango, com pele, cru|P|149|20.8|0|6.7|
408|Peito de frango, sem pele, cozido|P|163|31.5|0|3.2||un:100,file:100,colher:20
409|Peito de frango, sem pele, cru|P|119|21.5|0|3|
410|Peito de frango, sem pele, grelhado|P|159|32|0|2.5||un:100,file:100,colher:20
411|Sobrecoxa de frango, com pele, assada|P|260|28.7|0|15.2||un:65
412|Sobrecoxa de frango, com pele, crua|P|255|15.5|0|20.9|
413|Sobrecoxa de frango, sem pele, assada|P|233|29.2|0|12||un:65
414|Sobrecoxa de frango, sem pele, crua|P|162|17.6|0|9.6|
415|Hambúrguer bovino, cru|P|215|13.2|4.2|16.2|
416|Hambúrguer bovino, frito|P|258|20|6.3|17||un:60
417|Hambúrguer bovino, grelhado|P|210|13.2|11.3|12.4||un:60
418|Linguiça de frango, crua|P|218|14.2|0|17.4|
419|Linguiça de frango, frita|P|245|18.3|0|18.5||un:60,gomo:60
420|Linguiça de frango, grelhada|P|244|18.2|0|18.4||un:60,gomo:60
421|Linguiça de porco, crua|P|227|16.1|0|17.6|
422|Linguiça de porco, frita|P|280|20.5|0|21.3||un:60,gomo:60
423|Linguiça de porco, grelhada|P|296|23.2|0|21.9||un:60,gomo:60
424|Mortadela|P|269|12|5.8|21.6||fatia:15
425|Peru assado|P|163|26.2|0|5.7||fatia:30
426|Peru, cru|P|94|18.1|0|1.8|
427|Bisteca de porco, crua|P|164|21.5|0|8|
428|Bisteca de porco, frita|P|311|33.7|0|18.5||un:100
429|Bisteca de porco, grelhada|P|280|28.9|0|17.4||un:100
430|Costela de porco, assada|P|402|30.2|0|30.3|
431|Costela de porco, crua|P|256|18|0|19.8|
432|Lombo de porco, assado|P|210|35.7|0|6.4||fatia:80,pedaco:80
433|Lombo de porco, cru|P|176|22.6|0|8.8|
434|Orelha de porco, salgada, crua|P|258|18.5|0|19.9|
435|Pernil de porco, assado|P|262|32.1|0|13.9||fatia:80,pedaco:80
436|Pernil de porco, cru|P|186|20.1|0|11.1|
437|Rabo de porco, salgado, cru|P|377|15.6|0|34.5|
438|Presunto, com capa de gordura|P|128|14.4|1.4|6.8||fatia:15
439|Presunto magro|P|94|14.3|2.1|2.7||fatia:15
440|Quibe assado|P|136|14.6|12.9|2.7|1.9|un:80
441|Quibe cru|P|109|12.4|10.8|1.7|1.6
442|Quibe frito|P|254|14.9|12.3|15.8||un:80
443|Salame|P|398|25.8|2.9|30.6||fatia:5
444|Toucinho, cru|P|593|11.5|0|60.3|
445|Toucinho, frito|P|697|27.3|0|64.3|
446|Bebida láctea de pêssego|D|55|2.1|7.6|1.9|0.3|copo:200,un:200,caixinha:200
447|Creme de leite|D|221|1.5|4.5|22.5||colher:15
448|Iogurte natural|D|51|4.1|1.9|3||un:170,pote:170,copo:200,colher:20
449|Iogurte natural desnatado|D|41|3.8|5.8|0.3||un:170,pote:170,copo:200,colher:20
451|Iogurte de morango|D|70|2.7|9.7|2.3|0.2|un:170,pote:170,copo:200,colher:20
452|Iogurte de pêssego|D|68|2.5|9.4|2.3|0.7|un:170,pote:170,copo:200,colher:20
453|Leite condensado|D|313|7.7|57|6.7||colher:20
454|Leite de cabra|D|66|3.1|5.2|3.8|
455|Leite achocolatado|D|83|2.1|14.2|2.2|0.6|copo:200,un:200,caixinha:200
456|Leite desnatado, em pó|D|362|34.7|53|0.9|
459|Leite integral, em pó|D|497|25.4|39.2|26.9|
460|Leite fermentado|D|70|1.9|15.7|0.1||un:80
461|Queijo minas frescal|D|264|17.4|3.2|20.2||fatia:30
462|Queijo minas meia cura|D|321|21.2|3.6|24.6||fatia:30
463|Queijo mussarela|D|330|22.6|3|25.2||fatia:20
464|Queijo parmesão|D|453|35.6|1.7|33.5||colher:10
465|Queijo processado|D|303|9.4|5.7|27.4||fatia:20
466|Queijo petit suisse, morango|D|121|5.8|18.5|2.8||un:45
467|Queijo prato|D|360|22.7|1.9|29.1||fatia:20
468|Requeijão cremoso|D|257|9.6|2.4|23.4||colher:25,colherc:10
469|Ricota|D|140|12.6|3.8|8.1||fatia:30,colher:20
470|Bebida isotônica|B|26|0|6.4|0||garrafa:500
471|Café coado, sem açúcar|B|9|0.7|1.5|0.1||xicara:50,copo:200,un:50
472|Cachaça|B|216|||||dose:50
473|Caldo de cana|B|65|0|18.2|0|0.1|copo:250
474|Cerveja pilsen|B|41|0.6|3.3|0||lata:350,copo:200,garrafa:600
475|Chá de erva-doce, sem açúcar|B|1|0|0.4|0||xicara:200,copo:200
476|Chá mate, sem açúcar|B|3|0|0.6|0.1||xicara:200,copo:200
477|Chá preto, sem açúcar|B|2|0|0.6|0||xicara:200,copo:200
478|Água de coco|B|22|0|5.3|0|0.1|un:300,copo:200
479|Água tônica|B|31|0|8|0||lata:350,copo:200,garrafa:600
480|Refrigerante de cola|B|34|0|8.7|0||lata:350,copo:200,garrafa:600
481|Refrigerante de guaraná|B|39|0|10|0||lata:350,copo:200,garrafa:600
482|Refrigerante de laranja|B|46|0|11.8|0||lata:350,copo:200,garrafa:600
483|Refrigerante de limão|B|40|0|10.3|0||lata:350,copo:200,garrafa:600
484|Omelete de queijo|P|268|15.6|0.4|22||un:120
485|Ovo de codorna, cru|P|177|13.7|0.8|12.7||un:10
486|Clara de ovo, cozida|P|59|13.4|0|0.1||un:33
487|Gema de ovo, cozida|P|353|15.9|1.6|30.8||un:17
488|Ovo cozido|P|146|13.3|0.6|9.5||un:50
489|Ovo cru|P|143|13|1.6|8.9||un:50
490|Ovo frito|P|240|15.6|1.2|18.6||un:50
491|Achocolatado em pó|O|401|4.2|91.2|2.2|3.9|colher:12
492|Açúcar cristal|O|387|0.3|99.6|0||colher:12,colherc:5,sache:5
493|Açúcar mascavo|O|369|0.8|94.5|0.1||colher:12,colherc:5,sache:5
494|Açúcar refinado|O|387|0.3|99.5|0||colher:12,colherc:5,sache:5
495|Chocolate ao leite|O|540|7.2|59.6|30.3|2.2|barra:90,quadrado:6,un:20
496|Chocolate ao leite com castanha-do-pará|O|559|7.4|55.4|34.2|2.5|barra:90,quadrado:6,un:20
497|Chocolate ao leite dietético|O|557|6.9|56.3|33.8|2.8|barra:90,quadrado:6,un:20
498|Chocolate meio amargo|O|475|4.9|62.4|29.9|4.9|barra:90,quadrado:6,un:20
499|Cocada branca|O|449|1.1|81.4|13.6|3.6|un:70
500|Doce de abóbora|O|199|0.9|54.6|0.2|2.3
501|Doce de leite|O|306|5.5|59.5|6||colher:20
502|Geleia de mocotó|O|106|2.1|24.2|0.1|
503|Glicose de milho|O|292|0|79.4|0|
504|Maria mole|O|301|3.8|73.6|0.2|0.7|un:35
505|Maria mole, coco queimado|O|307|3.9|75.1|0.1|0.6|un:35
506|Marmelada|O|257|0.4|70.8|0.1|4.1|fatia:30
507|Mel|O|309|0|84|0||colher:20,colherc:7
508|Melado|O|297|0|76.6|0||colher:20,colherc:7
509|Quindim|O|411|4.7|46.3|24.4|3.2|un:35
510|Rapadura|O|352|1|90.8|0.1|
511|Café em pó, torrado|O|419|14.7|65.8|11.9|51.2
512|Cappuccino em pó|O|417|11.3|73.6|8.6|2.4
513|Fermento em pó, químico|O|90|0.5|43.9|0.1|
514|Fermento, biológico, levedura, tablete|O|90|17|7.7|1.5|4.2
515|Gelatina, sabores variados, pó|O|380|8.9|89.2|0|
518|Shoyu (molho de soja)|O|61|3.3|11.6|0.3||colher:10
519|Tempero pronto à base de sal|O|21|2.7|2.1|0.3|0.6
520|Azeitona preta|O|194|1.2|5.5|20.3|4.6|un:4
521|Azeitona verde|O|137|0.9|4.1|14.2|3.8|un:4
522|Chantilly, spray, com gordura vegetal|O|315|0.5|16.9|27.3|
523|Leite de coco|O|166|1|2.2|18.4|0.7
524|Maionese|O|302|0.6|7.9|30.5||colher:12
525|Acarajé|O|289|8.3|19.1|19.9|9.4|un:100
526|Arroz carreteiro|O|154|10.8|11.6|7.1|1.5|colher:25,escumadeira:90
527|Baião de dois|O|136|6.2|20.4|3.2|5.1|colher:25,escumadeira:90
528|Barreado|O|165|18.3|0.2|9.5|0.1
529|Bife a cavalo|O|291|23.7|0|21.1|
530|Bolinho de arroz|O|274|8|41.7|8.3|2.7|un:35
531|Camarão à baiana|O|101|7.9|3.2|6|0.4
532|Charuto de repolho|O|78|6.8|10.1|1.1|1.5
533|Cuscuz de milho, cozido com sal|O|113|2.2|25.3|0.7|2.1|fatia:100,pedaco:100
534|Cuscuz paulista|O|142|2.6|22.5|4.6|2.4
535|Cuxá, molho|O|80|5.6|5.7|3.6|3
536|Dobradinha|O|125|19.8|0|4.4|
537|Estrogonofe de carne|O|173|15|3|10.8||colher:35,concha:130
538|Estrogonofe de frango|O|157|17.6|2.6|8||colher:35,concha:130
539|Feijão tropeiro mineiro|O|152|10.2|19.6|6.8|3.6|colher:35
540|Feijoada|O|117|8.7|11.6|6.5|5.1|concha:200,prato:400
541|Frango com açafrão|O|113|9.7|4.1|6.2|0.2
542|Macarrão à bolonhesa|O|120|4.9|22.5|0.9|0.8|pegador:110,escumadeira:110,colher:25,prato:250
543|Maniçoba|O|134|10|3.4|8.7|2.2
544|Quibebe|O|86|8.6|6.6|2.7|1.7
545|Salada de legumes com maionese|O|96|1.1|8.9|7|2.2|colher:35
546|Salada de legumes no vapor|O|35|2|7.1|0.3|2.5|colher:35
547|Salpicão de frango|O|148|13.9|4.6|7.8|0.4|colher:35
548|Sarapatel|O|123|18.5|1.1|4.4|
549|Tabule|O|57|2|10.6|1.2|2.1
550|Tacacá|O|47|7|3.4|0.4|0.2
551|Tapioca com manteiga|O|348|0.1|63.6|10.9|0|un:100
552|Tucupi, com pimenta-de-cheiro|O|27|2.1|4.7|0.3|0.2
553|Vaca atolada|O|145|5.1|10.1|9.3|2.3
554|Vatapá|O|255|6|9.7|23.2|1.7
555|Virado à paulista|O|307|10.2|14.1|25.6|2.2
556|Yakisoba|O|113|7.5|18.3|2.6|1.1|prato:350
557|Amendoim, cru|P|544|27.2|20.3|43.9|8|punhado:25,colher:15
558|Amendoim torrado, salgado|P|606|22.5|18.7|54|7.8|punhado:25,colher:15
559|Ervilha, em vagem|P|88|7.5|14.2|0.5|9.7
560|Ervilha em conserva|P|74|4.6|13.4|0.4|5.1|colher:27,lata:170
561|Feijão carioca, cozido|P|76|4.8|13.6|0.5|8.5|concha:100,colher:20
562|Feijão carioca, cru|P|329|20|61.2|1.3|18.4
563|Feijão fradinho, cozido|P|78|5.1|13.5|0.6|7.5|concha:100,colher:20
564|Feijão fradinho, cru|P|339|20.2|61.2|2.4|23.6
565|Feijão jalo, cozido|P|93|6.1|16.5|0.5|13.9|concha:100,colher:20
566|Feijão jalo, cru|P|328|20.1|61.5|0.9|30.3
567|Feijão preto, cozido|P|77|4.5|14|0.5|8.4|concha:100,colher:20
568|Feijão preto, cru|P|324|21.3|58.8|1.2|21.8
569|Feijão rajado, cozido|P|85|5.5|15.3|0.4|9.3|concha:100,colher:20
570|Feijão rajado, cru|P|326|17.3|62.9|1.2|24
571|Feijão rosinha, cozido|P|68|4.5|11.8|0.5|4.8|concha:100,colher:20
572|Feijão rosinha, cru|P|337|20.9|62.2|1.3|20.6
573|Feijão roxo, cozido|P|77|5.7|12.9|0.5|11.5|concha:100,colher:20
574|Feijão roxo, cru|P|331|22.2|60|1.2|33.8
575|Grão-de-bico, cru|P|355|21.2|57.9|5.4|12.4
576|Guandu, cru|P|344|19|64|2.1|21.3
577|Lentilha, cozida|P|93|6.3|16.3|0.5|7.9|concha:100,colher:20
578|Lentilha, crua|P|339|23.2|62|0.8|16.9
579|Paçoca de amendoim|P|487|16|52.4|26.1|7.3|un:18
580|Pé de moleque|P|503|13.2|54.7|28|3.4|un:20
581|Farinha de soja|P|404|36|38.4|14.6|20.2
582|Bebida de soja (extrato), natural|P|39|2.4|4.3|1.6|0.4|copo:200
583|Extrato de soja, em pó|P|459|35.7|28.5|26.2|7.3
584|Tofu (queijo de soja)|P|64|6.6|2.1|4|0.8|fatia:40
585|Tremoço, cru|P|381|33.6|43.8|10.3|32.3
586|Tremoço, em conserva|P|121|11.1|12.4|3.8|14.4
587|Amêndoa torrada, salgada|O|581|18.6|29.5|47.3|11.6|un:1.2,punhado:20
588|Castanha-de-caju, torrada e salgada|O|570|18.5|29.1|46.3|3.7|un:2.5,punhado:25
589|Castanha-do-pará|O|643|14.5|15.1|63.5|7.9|un:4
590|Coco, cru|O|406|3.7|10.4|42|5.4|colher:8,pedaco:30
592|Farinha de mesocarpo de babaçu, crua|O|329|1.4|79.2|0.2|17.9
593|Gergelim (semente)|O|584|21.2|21.6|50.4|11.9|colher:10
594|Linhaça (semente)|O|495|14.1|43.3|32.3|33.5|colher:10
595|Pinhão, cozido|O|174|3|43.9|0.7|15.6|un:5
596|Pupunha, cozida|O|219|2.5|29.6|12.8|4.3
597|Noz|O|620|14|18.4|59.4|7.2|un:5
u1|Leite integral|D|61|3.2|4.8|3.3|0|copo:200,xicara:200,colher:15
u2|Leite desnatado|D|34|3.4|5|0.1|0|copo:200,xicara:200
u3|Macarrão, cozido|C|158|5.8|30.9|0.9|1.8|pegador:110,escumadeira:110,colher:25,prato:220
u4|Pizza de queijo|O|266|11.4|33.3|9.7|2.3|fatia:110,pedaco:110
u5|Tilápia, assada ou grelhada|P|128|26.2|0|2.7|0|un:120,file:120
u6|Grão-de-bico, cozido|P|164|8.9|27.4|2.6|7.6|colher:22,concha:100
u7|Quinoa, cozida|C|120|4.4|21.3|1.9|2.8|colher:20
u8|Pasta de amendoim|O|598|22.2|22.3|51.4|5|colher:16,colherc:6
u9|Queijo cottage|D|98|11.1|3.4|4.3|0|colher:25
u10|Sorvete de creme|O|207|3.5|23.6|11|0.7|bola:60
u11|Vinho tinto|B|85|0.1|2.6|0|0|taca:150
u12|Whey protein (pó)|S|352|78.1|6.3|1.6|3.1|dose:30,colher:10
u13|Granola|C|489|13.7|53.9|24.3|8.9|colher:12,xicara:100
u14|Batata palha|C|522|6.7|53.3|34.4|3.4|punhado:20,colher:5
u15|Hambúrguer no pão (simples)|O|263|13.3|29.6|10.2||un:100
u16|Cachorro-quente simples|O|247|10.6|18.4|14.8||un:98
u17|Creme de avelã com chocolate|O|539|5.4|62.4|29.7|5.4|colher:19,colherc:7
u18|Refrigerante zero|B|0|0|0|0|0|lata:350,copo:200
u19|Cream cheese|D|350|6.2|5.5|34.4|0|colher:15
u20|Iogurte grego natural|D|97|9|4|5|0|pote:150,colher:20
u21|Iogurte grego natural, zero gordura|D|59|10.2|3.6|0.4|0|pote:150,colher:20
u22|Leite semidesnatado|D|42|3.4|5|1|0|copo:200,xicara:200
u23|Kefir natural|D|41|3.8|4.5|0.9|0|copo:200,xicara:200
u24|Queijo provolone|D|351|25.6|2.1|26.6|0|fatia:20
u25|Queijo gorgonzola|D|353|21.4|2.3|28.7|0|fatia:30,pedaco:30
u26|Queijo brie|D|334|20.8|0.5|27.7|0|fatia:30,pedaco:30
u27|Queijo gouda|D|356|24.9|2.2|27.4|0|fatia:20
u28|Queijo cheddar|D|404|22.9|3.1|33.3|0|fatia:20
u29|Bebida de amêndoas, sem açúcar|B|15|0.6|0.6|1.1|0|copo:200,xicara:200
u30|Chia (semente)|O|486|16.5|42.1|30.7|34.4|colher:12,colherc:4
u31|Semente de girassol, torrada|O|582|19.3|24.1|49.8|11.1|colher:9,punhado:30
u32|Semente de abóbora, torrada|O|574|29.8|14.7|49.1|6.5|colher:9,punhado:30
u33|Pistache torrado|O|572|21.1|28.3|45.8|10.3|punhado:30
u34|Macadâmia|O|718|7.9|13.8|75.8|8.6|punhado:30,un:3
u35|Avelã|O|628|15|16.7|60.8|9.7|punhado:30,un:1
u36|Mirtilo (blueberry)|F|57|0.7|14.5|0.3|2.4|punhado:50,xicara:148
u37|Framboesa|F|52|1.2|11.9|0.7|6.5|punhado:50,xicara:123
u38|Amora-preta|F|43|1.4|9.6|0.5|5.3|punhado:50,xicara:144
u39|Cereja|F|63|1.1|16|0.2|2.1|un:8,punhado:60
u40|Damasco seco|F|241|3.4|62.6|0.5|7.3|un:7
u41|Uva-passa|F|299|3.1|79.2|0.5|3.7|colher:10,punhado:30
u42|Tâmara seca|F|282|2.5|75|0.4|8|un:7
u43|Ameixa seca|F|240|2.2|63.9|0.4|7.1|un:9
u44|Cranberry seco|F|308|0.2|82.8|1.1|5.3|colher:10,punhado:30
u45|Lichia|F|66|0.8|16.5|0.4|1.3|un:10
u46|Cogumelo champignon, cru|V|22|3.1|3.3|0.3|1|xicara:70,un:18
u47|Champignon em conserva|L|25|1.9|5.1|0.3|2.4|colher:15,xicara:156
u48|Aspargo, cozido|L|22|2.4|4.1|0.2|2|un:15
u49|Espinafre, cozido|V|23|3|3.8|0.3|2.4|colher:25,xicara:180
u50|Couve-de-bruxelas, cozida|V|36|2.6|7.1|0.5|2.6|un:21
u51|Edamame, cozido|P|121|11.9|8.9|5.2|5.2|punhado:40,xicara:155
u52|Ervilha fresca, cozida|L|84|5.4|15.6|0.2|5.5|colher:20,xicara:160
u53|Peito de peru (frios)|P|109|21.8|3.5|0.8|0.5|fatia:15
u54|Salsicha|P|290|10.3|4.2|25.8|0|un:50
u55|Bacon frito|P|468|33.9|1.7|35.1|0|fatia:11
u56|Nuggets de frango|P|260|12.4|16.3|16.1|1.3|un:17
u57|Atum em água (lata)|P|86|19.4|0|1|0|lata:120,colher:20
u58|Polvo, cozido|P|164|29.8|4.4|2.1|0|pedaco:30
u59|Lula frita|P|175|17.9|7.8|7.5|0|un:15
u60|Kani|P|95|7.6|15|0.5|0.5|un:16
u61|Cordeiro, pernil assado|P|258|25.6|0|16.5|0|fatia:85
u62|Pato assado, sem pele|P|201|23.5|0|11.2|0|pedaco:85
u63|Pão de hambúrguer|C|279|9.8|50.1|3.9|1.8|un:50
u64|Pão sírio|C|275|9.1|55.7|1.2|2.2|un:60
u65|Tortilha de trigo (wrap)|C|306|8.2|49.4|8|3.5|un:48
u66|Croissant|C|406|8.2|45.8|21|2.6|un:57
u67|Panqueca simples|C|227|6.4|28.3|9.7||un:40
u68|Waffle|C|291|7.9|32.9|14.1||un:75
u69|Cuscuz marroquino, cozido|C|112|3.8|23.2|0.2|1.4|colher:25,xicara:157
u70|Batata inglesa, assada com casca|C|93|2.5|21.2|0.1|2.2|un:150
u71|Purê de batata|C|113|1.9|16.8|4.2|1.5|colher:45,escumadeira:100
u72|Batata frita de lanchonete|C|312|3.4|41.4|14.7|3.8|punhado:40,un:5
u73|Macarrão integral, cozido|C|149|6|30.1|1.7|3.9|pegador:110,escumadeira:110,colher:25,prato:220
u74|Biscoito de arroz|C|387|8.2|81.5|2.8|4.2|un:9
u75|Pipoca sem óleo|C|387|12.9|77.8|4.5|14.5|xicara:8,punhado:5
u76|Pipoca de micro-ondas|C|535|8.4|57.3|30.2|10|xicara:8,punhado:5,pacote:90
u77|Salgadinho de milho sabor queijo|C|519|7.4|60.8|27.4|5.1|punhado:20,pacote:45
u78|Barra de cereal|C|443|7.4|67.3|17.2|4.6|un:22,barra:22
u79|Cookie com gotas de chocolate|O|492|5.1|65.4|24.7|2|un:13
u80|Brownie|O|466|6.2|50.2|29.1||un:50,pedaco:50
u81|Cheesecake|O|321|5.5|25.5|22.5|0.4|fatia:80,pedaco:80
u82|Donut com cobertura|O|403|6.4|44.3|22.8|1.2|un:60
u83|Chocolate amargo 70%|O|598|7.8|45.9|42.6|10.9|barra:80,quadrado:6
u84|Chocolate branco|O|539|5.9|59.2|32.1|0.2|barra:80,quadrado:6
u85|Cacau em pó|O|228|19.6|57.9|13.7|37|colher:6,colherc:2
u86|Gelatina pronta|O|62|1.2|14.2|0|0|pote:120,taca:120
u87|Gelatina diet pronta|O|20|0.8|4.2|0|0|pote:120,taca:120
u88|Geleia de fruta|O|278|0.4|68.9|0.1|1.1|colher:20,colherc:7
u89|Milk-shake de baunilha|B|112|3.9|17.8|3|0|copo:300
u90|Milk-shake de chocolate|B|119|3.1|21.2|2.7|0.3|copo:300
u91|Ketchup|O|101|1|27.4|0.1|0.3|colher:17,sache:7
u92|Mostarda|O|60|3.7|5.8|3.3|4|colher:15,colherc:5,sache:5
u93|Molho barbecue|O|172|0.8|40.8|0.6|0.9|colher:17,sache:20
u94|Maionese light|O|238|0.4|9.2|22.2|0|colher:15,sache:7
u95|Vinagre|O|19|0|0.3|0|0|colher:15
u96|Homus|O|166|7.9|14.3|9.6|6|colher:25
u97|Vinho branco|B|82|0.1|2.6|0|0|taca:150
u98|Destilado (vodca, uísque, gim, rum)|B|231|0|0|0|0|dose:50
u99|Cerveja light|B|29|0.2|1.6|0|0|lata:350,copo:200
u100|Cerveja sem álcool|B|37|0.2|8.1|0.1|0|lata:350,garrafa:330,copo:200
u101|Energético|B|45|0|11.3|0|0|lata:250,copo:200
u102|Suco de maçã|B|46|0.1|11.3|0.1|0.2|copo:200
u103|Suco de abacaxi|B|53|0.4|12.9|0.1|0.2|copo:200
u104|Suco de tomate|B|17|0.9|3.5|0.3|0.4|copo:200
u105|Limonada|B|40|0.1|10.4|0|0|copo:200
u106|Cheeseburger|O|270|13.5|25.5|12.9|1.9|un:127
u107|Cheeseburger com salada|O|254|13.1|25|11.5|1.4|un:115
u108|Cheeseburger duplo|O|282|16.2|18|16.2|0.9|un:155
u109|Pizza de pepperoni|O|282|11.7|32|11.9|2.3|fatia:111,pedaco:111
u110|Lasanha à bolonhesa|O|185|10.8|11.4|10.7|1.5|pedaco:250`;
  // Pratos que não estão em nenhuma das duas tabelas: conta feita com a receita mais comum e os
  // valores acima. Linha: código | nome | categoria | peso pronto (g) | medidas | ingredientes (código:g).
  // O peso pronto é menor ou maior que a soma porque o prato perde ou ganha água no fogo.
  const RECEITAS = `r1|Brigadeiro|O|415|un:20|453:395,491:30,261:15,495:40
r2|Beijinho|O|405|un:20|453:395,261:15,590:60
r3|Frango à parmegiana|P|200|un:200,file:200|401:120,463:30,159:50
r4|Bife à parmegiana|P|200|un:200,bife:200|340:120,463:30,159:50
r5|Macarrão ao molho de tomate|C|285|pegador:130,prato:285|u3:200,159:80,260:5
r6|Macarrão ao molho branco|C|300|pegador:130,prato:300|u3:200,u1:90,35:6,261:6,464:8
r7|Macarrão alho e óleo|C|215|pegador:110,prato:215|u3:200,260:12,82:5
r8|Sushi de salmão|O|30|un:30|3:20,316:10
r9|Temaki de salmão|O|180|un:180|3:90,316:70,u19:20
r10|Sashimi de salmão|P|100|un:15,fatia:15|316:100
r11|Esfiha de carne|O|80|un:80|35:32,272:3,494:1,326:18,157:10,107:5
r12|Moqueca de peixe|P|270|concha:130,prato:270|302:150,523:50,259:8,157:40,144:20,107:25
r13|Sopa de legumes|O|263|concha:130,prato:350|91:60,109:30,112:30,107:10,272:3
r14|Canja de galinha|O|287|concha:130,prato:350|3:60,408:50,109:15,107:10,272:2
r15|Caldo verde|O|254|concha:130,prato:350|91:90,115:20,422:20,260:4
r16|Caldo de feijão|O|198|concha:130,copo:200|561:120,u55:8,107:8,272:2
r17|Vinagrete|V|118|colher:20|157:60,107:25,144:15,260:8,u95:10
r18|Pudim de leite|O|950|fatia:100,pedaco:100|453:395,u1:400,489:150,494:120
r19|Mousse de maracujá|O|715|taca:100,pote:100|453:395,447:200,232:120
r20|Bolo de cenoura com cobertura|C|1120|fatia:80,pedaco:80|110:250,489:150,272:180,35:240,494:360,491:30,261:15,u1:50
r21|Torta de frango|O|1240|pedaco:150,fatia:150|35:200,u1:240,489:150,272:120,408:350,157:80,107:60,468:100,45:60
r22|Escondidinho de carne-seca|O|520|pedaco:200,concha:130|129:250,u1:50,261:15,384:150,463:40,107:30
r23|Sanduíche natural de frango|O|142|un:142|52:50,408:50,524:12,110:20,78:10
r24|Caipirinha|B|180|copo:180|472:50,494:20,220:30
r25|Crepioca|C|70|un:70|489:50,146:20
r26|Tapioca sem recheio|C|50|un:50,colher:15|146:34
r27|Panqueca de banana e aveia|C|132|un:132|182:80,489:50,7:15
r28|Açaí na tigela com banana e granola|O|370|pote:370,copo:300|167:300,182:50,u13:20
r29|Hambúrguer artesanal com queijo|O|255|un:255|u63:60,417:130,u28:25,524:10,157:20,78:10
r30|Ovo mexido|P|49|un:49,colher:20|489:50,261:3
r31|Omelete simples|P|92|un:92|489:100,272:3
r32|Salada de frutas|F|160|pote:160,copo:160,taca:160|182:40,222:40,226:40,214:40`;
  const CAT = { P: "Proteínas", C: "Carboidratos", F: "Frutas", V: "Verduras", L: "Legumes", D: "Laticínios", B: "Bebidas", S: "Suplementos", O: "Outros" };
  const n = (v) => (v === "" || v == null ? null : Number(v));
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9%]+/g, " ").trim();
  // no texto acima as medidas estão sem acento
  const COMO = { xicara: "xícara", pedaco: "pedaço", file: "filé", sache: "sachê", taca: "taça", quadrado: "quadradinho" };
  const lerMedidas = (t) => { const o = {}; (t || "").split(",").filter(Boolean).forEach((m) => { const x = m.split(":"); o[COMO[x[0]] || x[0]] = Number(x[1]); }); return o; };
  let itens = null, porNome = null;
  function lista() {
    if (itens) return itens;
    itens = BRUTO.trim().split("\n").map((l) => {
      const p = l.split("|"), medidas = lerMedidas(p[8]), k = norm(p[1]);
      return { id: p[0], nome: p[1], k, palavras: k.split(" "), categoria: CAT[p[2]], liquido: p[2] === "B" || /^(leite|suco|bebida)/.test(k) && !/ po$|condensado|coco/.test(k), kcal: n(p[3]), proteina: n(p[4]), carbo: n(p[5]), gordura: n(p[6]), fibra: n(p[7]), medidas, fonte: p[0][0] === "u" ? "USDA" : "TACO" };
    });
    const por = new Map(itens.map((x) => [x.id, x]));
    RECEITAS.trim().split("\n").forEach((l) => {
      const p = l.split("|"), pronto = Number(p[3]), medidas = lerMedidas(p[4]), k = norm(p[1]), v = {}, partes = p[5].split(",").map((i) => i.split(":"));
      ["kcal", "proteina", "carbo", "gordura", "fibra"].forEach((c) => { const t = partes.reduce((s, i) => s + ((por.get(i[0])[c] || 0) * Number(i[1])) / pronto, 0); v[c] = c === "kcal" ? Math.round(t) : Math.round(t * 10) / 10; });
      itens.push(Object.assign({ id: p[0], nome: p[1], k, palavras: k.split(" "), categoria: CAT[p[2]], liquido: p[2] === "B" }, v, { medidas, fonte: "Receita" }));
    });
    return itens;
  }
  // palavras que quase todo mundo usa → como a tabela chama
  const SINONIMOS = { aipim: "mandioca", macaxeira: "mandioca", mandioquinha: "baroa", muzarela: "mussarela", mucarela: "mussarela", mozarela: "mussarela", muzzarela: "mussarela", mexirica: "mexerica", bergamota: "tangerina", mamao: "mamao", hamburger: "hamburguer", iogurt: "iogurte", yogurte: "iogurte", danone: "iogurte", bolacha: "biscoito", abobora: "abobora", jerimum: "abobora",
    espaguete: "macarrao", massa: "macarrao", penne: "macarrao", coca: "cola", guarana: "guarana", sprite: "limao", strogonoff: "estrogonofe", estrogonoff: "estrogonofe", file: "file", pao: "pao", paes: "pao", ovos: "ovo", frangos: "frango", bifes: "bife", whey: "whey", nescau: "achocolatado", toddy: "achocolatado", requeijao: "requeijao", catupiry: "requeijao", cha: "cha", breja: "cerveja", chopp: "cerveja", chope: "cerveja", esfirra: "esfiha", sfiha: "esfiha", miojo: "instantaneo", lamen: "instantaneo", blueberry: "mirtilo", vodka: "vodca", whisky: "uisque", whiskey: "uisque", gin: "gim", hummus: "homus", blanquet: "peru", patinho: "patinho", nutella: "avela", hotdog: "cachorro" };
  const PADRAO = { arroz: "3", feijao: "561", ovo: "488", ovos: "488", pao: "53", banana: "182", maca: "222", acai: "167", laranja: "214", leite: "u1", cafe: "471", frango: "410", "peito de frango": "410", carne: "377", bife: "377", "carne moida": "326", macarrao: "u3", batata: "91", "batata doce": "88", queijo: "461", iogurte: "448", alface: "78", tomate: "157", cenoura: "110", mamao: "226", manga: "229", uva: "256", pera: "243", tangerina: "251", mexerica: "238", goiaba: "200", presunto: "439", manteiga: "261", margarina: "265", azeite: "260", oleo: "272", acucar: "494", salada: "78", chocolate: "495", refrigerante: "480", cerveja: "474", suco: "215", "suco de laranja": "215", cha: "476", peixe: "u5", tilapia: "u5", salmao: "317", atum: "277", sardinha: "319", hamburguer: "u15", "batata palha": "u14", "cachorro quente": "u16", "hot dog": "u16", nutella: "u17", "refrigerante zero": "u18", "coca zero": "u18", "coca cola zero": "u18", "guarana zero": "u18", linguica: "423", pizza: "u4", aveia: "7", tapioca: "551", cuscuz: "533", brocolis: "100", couve: "116", abobora: "64", mandioca: "129", farofa: "131", pipoca: "61", amendoim: "558", castanha: "588", whey: "u12", sorvete: "u10", vinho: "u11", lasanha: "u110", salsicha: "u54", bacon: "u55", "peito de peru": "u53", "ovo mexido": "r30", "ovos mexidos": "r30", sopa: "r13", canja: "r14", sushi: "r8", temaki: "r9", sashimi: "r10", esfiha: "r11", esfirra: "r11", parmegiana: "r3", pudim: "r18", mousse: "r19", "bolo de cenoura": "r20", "manteiga sem sal": "262", "batata frita": "93", couscous: "u69", torta: "r21", "sanduiche natural": "r23", miojo: "39", "macarrao instantaneo": "39", "barra de cereal": "u78", "barrinha de cereal": "u78", "iogurte grego": "u20", "leite semidesnatado": "u22", ketchup: "u91", catchup: "u91", mostarda: "u92", nuggets: "u56", cookie: "u79", cogumelo: "u46", champignon: "u47", "pao de hamburguer": "u63", wrap: "u65", "rap 10": "u65", rap10: "u65", "batata assada": "u70", pure: "u71", "suco de maca": "u102", limonada: "u105", cheeseburger: "u106", cheeseburguer: "u106", "macarrao integral": "u73", pistache: "u33", geleia: "u88", gelatina: "u86", bolo: "16", biscoito: "13", abacate: "163", abacaxi: "164", melancia: "235", melao: "236", morango: "239", kiwi: "207", mel: "507", requeijao: "468", mussarela: "463", ricota: "469", peru: "425", porco: "432", lombo: "432", costela: "347", picanha: "381", lentilha: "577", "grao de bico": "u6", quinoa: "u7", polenta: "62", pepino: "142", beterraba: "97", chuchu: "112", abobrinha: "70", espinafre: "120", repolho: "149", rucula: "152", agriao: "75", limao: "220", pessego: "244", ameixa: "172", caqui: "189", coxinha: "386", pastel: "56", empada: "389", quibe: "442", omelete: "484", tofu: "584", salame: "443", mortadela: "424", "pao de queijo": "140", "pao integral": "52", "pao de forma": "52", "pao frances": "53", estrogonofe: "538", feijoada: "540", "coca cola": "480", granola: "u13" };
  // palavras gerais, que não aparecem no nome dos itens
  const GRUPOS = { peixe: ["u5", "317", "303", "308", "320", "277", "280", "313"], bife: ["377", "346", "370", "381", "358", "340"], salada: ["78", "157", "152", "110", "546"], fruta: ["182", "222", "214", "226", "235", "239"] };
  const porId = (id) => lista().find((x) => x.id === String(id)) || null;
  // item da tabela com exatamente este nome (sem ligar para acento e vírgula)
  function exato(nome) { if (!porNome) { porNome = new Map(); lista().forEach((x) => porNome.set(x.k, x)); } return porNome.get(norm(nome)) || null; }
  const singular = (w) => (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.replace(/oes$/, "ao").replace(/aes$/, "ao").replace(/([rz])es$/, "$1").replace(/ns$/, "m").replace(/s$/, "") : w);

  // melhores resultados para o que foi digitado: [{…item, pontos}]
  function buscar(texto, limite) {
    const q = norm(texto);
    if (q.length < 2) return [];
    const pal = q.split(" ").filter((w) => w && !/^(de|da|do|com|sem|e|o|a|um|uma)$/.test(w)).map((w) => { const s = singular(w); return SINONIMOS[w] || SINONIMOS[s] || s; });
    if (!pal.length) return [];
    const padrao = PADRAO[q] || PADRAO[pal.join(" ")];
    const out = [];
    lista().forEach((x) => {
      let p = 0;
      const fixo = x.id === padrao || (GRUPOS[pal[0]] && pal.length === 1 && GRUPOS[pal[0]].indexOf(x.id) !== -1);
      for (let i = 0; i < pal.length && !fixo; i++) {
        const w = pal[i];
        const j = x.palavras.findIndex((z) => z === w), k = j !== -1 ? j : x.palavras.findIndex((z) => z.indexOf(w) === 0);
        if (k === -1) return;
        if (pal.length === 1 && k > 0 && /^(com|sem)$/.test(x.palavras[k - 1])) return; // "sal" não é "manteiga com sal"
        p += (j !== -1 ? 10 : 5) - Math.min(k, 4) * 1.5;
      }
      p -= x.palavras.length * 0.35;
      if (/\bcru[a]?$|\bcrus?\b/.test(x.k) && ["Proteínas", "Carboidratos"].indexOf(x.categoria) !== -1) p -= 2.5; // quase sempre se come cozido
      if (Object.keys(x.medidas).length) p += 1;
      if (fixo) p += x.id === padrao ? 24 : 9;
      out.push(Object.assign({ pontos: p }, x));
    });
    out.sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome));
    const corte = out.length ? Math.min(out[0].pontos, 12) - 13 : 0;
    return out.filter((x) => x.pontos >= corte).slice(0, limite || 8);
  }
  // vira um cadastro de alimento do app
  function paraAlimento(x) {
    const un = x.liquido ? "ml" : "g", preco = { porcao: 100, unidade: un };
    return Object.assign({ nome: x.nome, categoria: x.categoria, kcal: x.kcal, proteina: x.proteina, carbo: x.carbo, gordura: x.gordura, fibra: x.fibra, fonte: x.fonte, taco: x.id }, preco, /^r|^u(19|[2-9]\d|1\d\d)$/.test(x.id) ? { medidas: Object.assign({}, x.medidas) } : {});
  }
  // medidas caseiras de um alimento já cadastrado (pela origem ou pelo nome)
  function medidasDe(a) {
    if (!a) return {};
    if (a.medidas && typeof a.medidas === "object") return a.medidas;
    const x = a.taco ? porId(a.taco) : exato(a.nome);
    return x ? x.medidas : {};
  }

  global.Taco = { lista, buscar, porId, exato, paraAlimento, medidasDe, norm, singular, PADRAO, SINONIMOS };
})(window);
