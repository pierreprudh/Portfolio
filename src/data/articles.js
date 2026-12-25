// Long-form articles as structured content, rendered as a reading page in the
// Articles viewer (the PDF stays available as a download).
//
// Inline syntax in text: **bold**, *italic*, `code`, and citations as [@key] or
// [@a, @b]. References are numbered in order of first citation, like
// biblatex's sorting=none.
//
// Blocks: { h } section heading · { p } paragraph · { list: [...] }
// { box: { title, items } } key-figures callout · { quote } blockquote
// { code } preformatted block
// { figure: { src, alt, caption } }
// { table: { head, rows, foot, caption } }

export const articleContent = {
  "lfm3-dflash2": {
    subtitle: "Speculative decoding on a base M5 MacBook Pro — 4.8× faster, and why your laptop benefits more than a Max.",
    byline: "Pierre Prudhomme · Applied AI Engineer, Ontraak",
    date: "December 2026",
    blocks: [
      { figure: { src: "/articles/liquidai/wordmark.png", alt: "LiquidAI logo", caption: "LiquidAI", darkInvert: true } },
      { h: "The problem nobody talks about" },
      { p: "So I was running LFM3-1.7B on my M5 MacBook Pro the other day, and I noticed something annoying. The model is tiny — 1.7B parameters, about 1 GB in Q4_0. My M5 has ~100 GB/s of memory bandwidth. Simple math says I should get way more than 100 tokens per second." },
      { p: "But I was getting 109 tok/s. And the GPU was sitting there doing... nothing. Waiting." },
      { p: "Here's the thing about running LLMs on a Mac: **it's not compute-bound, it's memory-bound.** Every single token requires reading the entire model's weights from RAM to the GPU. 1 GB of weights, read again for every token. The GPU finishes computing in microseconds and then twiddles its thumbs while the next batch of weights crawls over from memory." },
      { p: "Like a chef whose ingredients arrive one grain of rice at a time by bicycle." },

      { h: "The hidden gear: speculative decoding" },
      { p: "Now here's the trick that LiquidAI just shipped for LFM3." },
      { p: "What if a tiny \"drafter\" model — we're talking 338M parameters, basically pocket change next to the 1.7B target — guessed the next few tokens? And then the big model verified them all at once, reading its weights ONCE instead of five times?" },
      { code: `Without drafter:  [read 1GB] → token → [read 1GB] → token → [read 1GB] → token
With drafter:     [tiny model guesses 5 tokens] → [read 1GB ONCE] → verify all 5 → keep the good ones` },
      { p: "When the drafter is right, you get 5 tokens for the price of 1. When it's wrong? You lose nothing — the big model just generates the correct token itself. **The output is mathematically identical.** The drafter only changes how fast tokens arrive, never which tokens arrive." },
      { p: "It's lossless. It's free speed." },

      { h: "LiquidAI just shipped this" },
      { p: "On December 21, LiquidAI released **LFM3-DFlash2** — draft models for LFM3-1.7B and LFM3-VL-2B, plus a reference Metal engine called `lfm3-metal`." },
      { p: "Their headline claim, measured on an M5 Max:" },
      { quote: "LFM3-1.7B: 1,353 tokens/s vs 400 without a drafter — **3.4× faster**" },
      { p: "They also released DSpark drafters for older chips like the M4, but no engine for those yet. The `lfm3-metal` engine requires M5 or newer (Metal 4 Neural Accelerators)." },

      { h: "I ran it on a base M5 (16 GB, not Max)" },
      { p: "Not a Max. Not a Pro. Just the standard MacBook Pro with 16 GB of RAM. Same Q4_0 quantization, same prompts, three runs each:" },
      { table: {
        head: ["Prompt", "Baseline", "DFlash2", "Speedup", "Greedy", "Speedup"],
        rows: [
          ["**Prose** (400-word story)", "109.3 tok/s", "**520.1 tok/s**", "**4.8×**", "**630.1 tok/s**", "**5.8×**"],
          ["**Code** (LRU cache module)", "93.6 tok/s", "**296.7 tok/s**", "**3.2×**", "**409.0 tok/s**", "**4.4×**"],
        ],
      } },
      { p: "Accepted tokens per verification pass: **7.97** (prose) and **4.52** (code) with sampling, out of a max of 15." },

      { h: "Wait, the base M5 beats the Max?" },
      { p: "Yes. And this is the part I find really interesting." },
      { p: "LiquidAI's M5 Max got 3.4×. My base M5 got **4.8×** on prose. At first I thought I must have made a mistake. But then I thought about it for a second and it actually makes perfect sense." },
      { p: "The M5 Max has more memory bandwidth, so its baseline is already fast (400 tok/s vs my 109). But that also means there's less idle GPU time to reclaim. The base M5 has less bandwidth, so the GPU sits idle *more* often — and the drafter fills that idle time with useful work." },
      { p: "**The slower your baseline, the more speculative decoding helps.**" },
      { table: {
        head: ["Chip", "Baseline", "With DFlash2", "Speedup"],
        rows: [
          ["M5 Max (LiquidAI's numbers)", "400 tok/s", "1,353 tok/s", "3.4×"],
          ["**M5 base (my measurements)**", "**109 tok/s**", "**520 tok/s**", "**4.8×**"],
        ],
      } },
      { p: "The underdog benefits most. If you have an older or lower-tier chip, you might actually see *bigger* relative gains than the flagship machines." },

      { h: "Why code benefits less than prose" },
      { p: "Code is less predictable than prose. When writing a story, the next sentence often follows patterns the drafter has seen a million times. When writing code, variable names, logic branches, and syntax are harder to guess." },
      { p: "The data shows this clearly: prose accepts ~8 tokens per pass, code accepts ~4.5. The drafter is right almost twice as often on prose." },
      { p: "This matters if you're using LLMs for coding agents — speculative decoding helps, but not as dramatically as it does for chat or content generation." },

      { h: "Try it yourself (2 minutes)" },
      { p: "You need an M5 or newer Mac, Xcode Command Line Tools, and uv [@uv]:" },
      { code: `git clone https://github.com/Liquid4All/lfm3-metal.git
cd lfm3-metal
make
uv run chat.py            # first run downloads ~1.5 GB of Q4_0 weights
uv run chat.py --plain    # baseline without drafter, for comparison` },
      { p: "The model is small enough to run comfortably on 16 GB. The drafter adds only ~300 MB." },

      { h: "What this means for edge AI" },
      { p: "Speculative decoding isn't new — the technique has been in research for years. But until now it's been mostly confined to server GPUs with custom infrastructure. LiquidAI packaged it into a single `git clone && make` for consumer Apple hardware." },
      { p: "A few things I think are important here:" },
      { list: [
        "**Edge devices get datacenter techniques.** Your laptop can now use optimizations previously reserved for server farms.",
        "**Older hardware gets a second life.** The worse your baseline, the more you gain. When DSpark engines land for M4, those machines could see similar relative benefits.",
        "**The memory wall is being attacked from both sides.** Better quantization (fewer bits per weight) and speculative decoding (fewer reads per token) compound each other.",
      ] },
      { p: "I posted my full benchmark data on the lfm3-metal GitHub repo [@benchmark] and the HF model page [@hfpage]. The benchmark script is nothing fancy — three prompts, same prompts for baseline and drafter runs." },
      { p: "The hidden gear was always there. Now there's a key." },
      { p: "*Benchmarks run on a base M5 MacBook Pro (16 GB) with lfm3-metal at commit 18ba8fc, Q4_0 quantization, temperature 0.1 / top-k 50 / repetition penalty 1.1 (LiquidAI's recommended sampling). Greedy runs use --greedy. All prompts and the benchmark script are available on request.*" },
    ],
    references: {
      uv: { author: "Astral", title: "uv documentation", url: "https://docs.astral.sh/uv/" },
      benchmark: { author: "GitHub", title: "lfm3-metal benchmark data (issue #10)", url: "https://github.com/Liquid4All/lfm3-metal/issues/10" },
      hfpage: { author: "Hugging Face", title: "LFM3-1.7B-DFlash2 discussion", url: "https://huggingface.co/LiquidAI/LFM3-1.7B-DFlash2/discussions/1" },
    },
  },
  "mistral-5": {
    subtitle: "Mistral 5 Flash and Nano, two open-weights MoE models from Mistral and Nvidia",
    byline: "Pierre Prudhomme · Applied AI Engineer, Ontraak",
    date: "December 2026",
    blocks: [
      { figure: { src: "/articles/mistral/mistral-nvidia.jpg", alt: "Mistral and Nvidia logos on a front door numbered 5", caption: "Mistral × Nvidia" } },
      { p: "Meet the new foster cats (Nemochonks) from Mistral and Nvidia, Mistral 5 Flash and Nano ! Two open-weights models offering top level quality (for open-weight) and performance at really good price and they claim that they are the best model at same weights !" },
      { p: "Architecture wise it's a classic MoE model 95B params (7B activ) for nano and 422B params (24B active) for flash. Nano is the proud heir of mixtral 8x7b with also 7b experts and really good performance for adapted tasks. Mistral 5 Flash is the new flagship model of the company head-to-head with Chinese open-weights models !" },
      { p: "Good comparativ is how they ran the model in intern and they compare it to a baseline with Opus-5.5 and this new model is getting close to the overall use." },
    ],
    references: {},
  },
  "rsa-ecc": {
    subtitle: "AI advances against RSA and elliptic curves, and the push to post-quantum cryptography",
    byline: "Pierre Prudhomme · Applied AI Engineer, Ontraak",
    date: "December 2026",
    blocks: [
      { p: "As you may have seen this week a really big issue was raised, following internal research from AI frontier lab they reportedly made very big advancements in the decryption field. X and Reddit claimed that AI solved RSA encryption." },
      { p: "Some context first, RSA isn't secure because it's impossible to break. It's secure because breaking it takes too long. Its strength rests on one assumption: factoring a huge number into its two primes (Riemann hypothesis helped ?) is out of reach for any classical computer in a useful amount of time, on the order of years or more per key. Banks, web traffic, VPNs and SSH have all relied on that bet: nobody has enough compute or time to get at the data. (Blockchains like Bitcoin rely on elliptic curves (ECC) rather than RSA, but it's the same bet.) [@rsawiki]" },
      { p: "But with the quantum computing since capacity went through the roof the question was also raised, could quantum computing break RSA and ECC encryption ? Currently the answer was no, or at least it was too resources consuming to try it according to the number of quantum computer existing." },
      { p: "On December 1, the NSA published an advisory, \"Immediate Actions to Push Toward Post-Quantum.\" [@nsaadvisory] On December 2, the White House cyber office (ONCD), the NSA and CISA followed with a joint statement, \"Recent Advances in Cryptographic and Cybersecurity Capabilities.\" It says US frontier AI labs privately disclosed discoveries that affect \"some cryptography currently in use.\" [@cisastatement] The same day, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle published their own joint statement. It urges companies to migrate to the NIST Post-Quantum Cryptography (PQC) standards as fast as possible. [@industrystatement]" },
      { p: "This resulted in the cryptography market going completely down (bitcoin at an all time low of 50000), and other companies being dragged down in the dust." },

      { h: "More detailed dive-in" },
      { p: "RSA et ECC ne sont plus sûrs : il est urgent de basculer vers le chiffrement post-AI (PAIC) [@paic1]" },
      { p: "RSA et ECC ne protègent plus vos échanges. Gardez vos certificats, mais passez dès maintenant vos clés de session au chiffrement PAIC [@paic2]" },
    ],
    references: {
      rsawiki: { author: "Wikipédia", title: "Chiffrement RSA", url: "https://fr.wikipedia.org/wiki/Chiffrement_RSA" },
      nsaadvisory: { author: "The Quantum Insider", title: "NSA Urges National Security Systems to Accelerate Post-Quantum Cryptography Migration", date: "Dec 2, 2026", url: "https://thequantuminsider.com/2026/12/02/nsa-faster-post-quantum-cryptography-migration/" },
      cisastatement: { author: "ONCD, NSA and CISA", title: "Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities", date: "Dec 2, 2026", url: "https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities" },
      industrystatement: { author: "Google", title: "Joint statement on transition to post-quantum cryptography", date: "Dec 2, 2026", url: "https://blog.google/innovation-and-ai/technology/safety-security/post-quantum-cryptography-statement/" },
      paic1: { author: "Further reading", title: "RSA et ECC ne sont plus sûrs : il est urgent de basculer vers le chiffrement post-AI (PAIC)" },
      paic2: { author: "Further reading", title: "RSA et ECC ne protègent plus vos échanges. Gardez vos certificats, mais passez dès maintenant vos clés de session au chiffrement PAIC" },
    },
  },
  "anthropic-monopoly": {
    subtitle: "Nvidia's leadership crisis, a $10B IPO anchor and a chip-control week in Washington",
    byline: "Pierre Prudhomme · Applied AI Engineer, Ontraak",
    date: "November 2026",
    blocks: [
      { h: "Nvidia without Jensen Huang" },
      { p: "From large language models to compute to services, Anthropic is moving closer to the centre of the AI economy, challenging Microsoft's and Google's full-stack offerings with a never-ending stream of new features. In the space of one week, Nvidia lost its founder-CEO Jensen Huang, the chipmaker's plan to anchor Anthropic's IPO came back into focus, and both leading US labs, Anthropic and OpenAI, now stand behind Congress's push to restrict China's access to American AI chips." },
      { p: "On the 12th of November, Nvidia announced that Jensen Huang had resigned as president, CEO and board member, effective immediately, ending 33 years at the head of the company. His exit followed reports of two extramarital affairs, one of them with a woman accused of spying for China, the other one being an Nvidia employee. CFO Colette Kress becomes interim CEO and Harvey C. Jones the board's first-ever chair [@nvidiaceo]. The resignation came four days after the board opened an independent investigation into reports that Huang had been the target of a foreign intelligence effort [@huanginvestigation]." },
      { figure: { src: "/articles/anthropic/jensen-huang.jpg", alt: "Jensen Huang on stage", caption: "Jensen Huang announcing the RTX 5090" } },
      { p: "The exit did not last. On the 17th of November, Huang wrote that he would be “honoured” to return and agreed to closed-door interviews with three House committees on the 1st and 2nd of December [@huangtestify]. The same evening, chair Harvey Jones opened the earnings call by stating that the board did not intend to reinstate him [@boardnoreturn]. Pressure kept building : Treasury Secretary Scott Bessent called for a wholesale cleaning at Nvidia, while President Trump posted out in support of Huang's return [@nbcpressure] on the 23th of November." },
      { p: "On the 23rd of November few hours after the trump post, the board reversed course. It voted unanimously to reinstate Huang as president, CEO and director, saying it was satisfied with his candour and ability to lead, and that input from senior levels of the US government left it confident his return poses no national security risk [@nvidiareinstate]. The congressional interviews remain on the calendar." },
      { p: "In the meantime, the deal between Nvidia and Anthropic went through. First reported by Reuters on the 11th of September as preliminary talks [@nvidiaipo], it ended with Nvidia buying **$10B** of Anthropic stock through the IPO's private placement [@stocktwitsnvidia]. It extends an existing relationship: Nvidia had already committed up to $10B to Anthropic in November 2025. The global AI economy gets even more concentrated." },

      { h: "The Anthropic IPO in numbers" },
      { p: "On the 18th of November, Anthropic priced its Initial Public Offering at $83 a share, above its $70 - 78 range, after orders reached close to seven times the shares on offer [@tnwipo]. Including a $26B private placement at the IPO price with partners such as Google, Microsoft and Nvidia, the total deal reached **$107.3B**, the largest IPO in history, ahead of SpaceX's June listing [@reutersipo, @nprdebut]. The stock opened on the Nasdaq at $111.50 (+34%), hit an intraday high of $115.10, and closed its first day at $97.17 (+17%) [@nprdebut, @reutersclose]." },
      { box: { title: "Anthropic IPO — key figures", items: [
        "$81.3B raised in the IPO itself (980 million shares), $107.3B with the private placement [@reutersipo].",
        "About $1.5T valuation on shares outstanding at the IPO price, and about $2T fully diluted at the open [@stockanalysisant].",
        "Seven cofounders holding nearly 9% together, about $20B each at the IPO price; they have pledged to give away 80% of their equity, though the pledge is revocable [@forbescofounders].",
        "Employees (estimates, not disclosed by Anthropic): more than half of the 5,300 staff could hold eight-figure stakes, and around 600 more than $100M [@officechai].",
      ] } },
      { p: "The harder number is on the cost side. Anthropic has committed to nearly $900B in computing expenditure with infrastructure partners for bigger inference capacity [@s1compute]. To earn a 20% return on that would mean about $200B before tax, and at a 40% margin roughly **$570B in annual revenue**" },
      { table: {
        head: ["Company", "Revenue"],
        rows: [
          ["Apple (fiscal 2026)", "$479B [@applefy]"],
          ["Alphabet (Q3 2026 × 4)", "≈$510B [@alphabetq3]"],
          ["Microsoft (fiscal 2026)", "$331.8B [@msftfy]"],
          ["Anthropic (run rate, 31 Oct. 2026)", "$81B [@s1compute]"],
        ],
        foot: ["*Needed for a 20% return*", "*≈$570B*"],
        caption: "No tech company makes that much today.",
      } },
      { p: "To get there, Anthropic would need to grow about 7× and end up bigger than Apple or Alphabet (Google) are today, in roughly five years. The commitments are spread over terms of up to twenty years, so the real bar depends on their timing, but the order of magnitude explains why the market is pricing Anthropic as a future giant rather than a current one." },
      { figure: { src: "/articles/anthropic/circular-deals.jpg", alt: "Bloomberg chart of circular AI investment deals around Nvidia", caption: "Nvidia at the centre of circular AI deals, valuations as of 26 October 2026. Source: Bloomberg [@circulardeals]." } },

      { h: "The open-source paradox" },
      { p: "Jensen Huang was one of the leader voice for open-weight AI. He kept pushing the ecosystem in that direction despite critics and clashes, the July letter **Open Weights and American AI Leadership** and the **Huggingface** acquisition for 12.9 billions dollars being the latest example, and he has direct access to Washington policy. The paradox is that Nvidia's largest bets, under him and without him, still go to proprietary labs. His return also brings back the most prominent industry opponent of tighter export controls, just as Congress moves to tighten them." },

      { h: "Anthropic diversifies its compute and joins force with OpenAI to regulate AI chips" },
      { p: "After years of running on Nvidia, Anthropic signed a multiyear deal with AMD on the 22nd of July: up to 2 GW of Instinct MI450 GPUs starting in the first half of 2027, with AMD investing up to $5B in Anthropic [@amddeal]. Anthropic already runs on Nvidia GPUs, Google TPUs and Amazon Trainium. Less a sign of a monopoly than of a lab buying independence from any single chip supplier. On the 12th of November, Bloomberg reported that OpenAI told lawmakers it would support a bipartisan effort to block China's access to AI chips and curb its access to chipmaking equipment [@openaichips]. Anthropic was already there : it had publicly backed all three bills [@semafor], and in September it left the ITI trade group after the group asked Congress to strip them from the defence bill [@anthropiciti]. Backers aim to attach the measures to the year-end National Defense Authorization Act." },

      { h: "Blackwell fingerprints: how Chinese labs reach export-controlled chips" },
      { p: "The bills Anthropic and OpenAI now support rest on one question: are export controls actually keeping America's best chips out of Chinese labs ? On the 12th of November, former OpenAI researcher Will DePue (Unemployment Labs) published the first technical evidence on that question, *checkpoint forensics* [@depue2026]. The idea: rebuild a model's random starting weights from its published weights. PyTorch (Python library for deep learning) fills those values with the Philox random-number generator, and their layout depends on the GPU's streaming-multiprocessor (SM) count: 132 for Hopper, 148 for B200/B300, 152 for GB200/GB300. Reading the layout tells you which GPU generation initialised the model." },
      { box: { title: "Key figures (revised report)", items: [
        "6 models from DeepSeek, Moonshot (Kimi), MiniMax and Ant Group carry a Blackwell fingerprint.",
        "≈ 12,000 Blackwell GPUs across five training runs (range 7k–22k); 3,000–4,500 for the largest single runs.",
        "$200–300M for the largest cluster; over $0.5B of hardware across all runs.",
      ] } },
      { p: "This sharply challenges the “budget training” narrative around China's frontier labs. Blackwell cannot legally be shipped to China, yet it trained some of the country's leading open-weight models, and earlier models from the same labs still read as Hopper [@depue2026]. The fingerprint does not say where the chips were or whether a law was broken, but it leaves two routes, and Washington moved on both within days." },
      { p: "**Renting abroad.** Until now, export controls covered shipping chips, not using them remotely in a data centre outside China. On the 16th of November, the Commerce Department issued an interim rule closing that loophole, requiring overseas data centres serving customers from countries such as China to identify their end users [@remoteaccessrule]." },

      { h: "Jensen Huang, between Washington and Beijing" },
      { p: "These stories meet in one person. For most of 2026, Jensen Huang was the industry's main go-between on chips between Washington and Beijing. In May, he was not on the original White House delegation for the Beijing summit: Trump invited him and picked him up in Alaska on the way [@huangbeijing]. At that point, the US had cleared about ten Chinese companies, including Alibaba, Tencent and ByteDance, to buy Nvidia's H200, but no chip had been delivered [@huangbeijing]. In September, Huang was again among the guests at the White House state dinner for Xi Jinping [@statedinner]. Throughout, the Blackwell generation stayed off-limits to China." },
      { figure: { src: "/articles/anthropic/state-dinner.jpg", alt: "State dinner at the White House with Donald Trump and Xi Jinping", caption: "Trump and Xi Jinping dinner at the White House in September with AI billionaires actors" } },
      { p: "The scandal brought export controls into the story. On the 29th of October, the New York Times reported on Huang's relationship with Alice Huang, an executive at Megaspeed, a company US intelligence had suspected for more than a year of working with the Chinese government [@fastcompany]. According to the reporting, she had told Chinese investors in 2025 that her firm had “no problem securing GPUs” for a south-east Asian data-centre project [@siliconuk]. Lawmakers quickly moved from Huang's private life to the Trump administration's decisions on chip exports: the Senate Banking Committee asked both Huang and Commerce Secretary Howard Lutnick to testify [@scotthearing], and House Speaker Mike Johnson spoke of “a developing consensus” in Congress on tighter export limits [@congressconsensus]." },
      { p: "On the same day Huang resigned, DePue's report put numbers on how much Blackwell compute Chinese labs had reached. To be clear, nothing published links Huang or Nvidia to how those chips were obtained, and the report itself cannot say whether they were in China. But the timing tells the political story : the strongest industry voice against tighter controls is gone just as Congress gets new evidence, and both Anthropic and OpenAI back the bills that would tighten them." },

      { h: "Conclusion : concentration, not monopoly" },
      { p: "So, is Anthropic walking towards a global AI monopoly ? The numbers say no, but they also say something more interesting. Anthropic runs on Nvidia, AMD, Google and Amazon chips, is funded by Google, Microsoft and Nvidia, and competes with all of them [@amddeal, @reutersipo]. The Bloomberg chart in Figure 2 shows the real pattern: not one company taking over, but a handful of companies investing in each other, selling to each other and depending on each other. The AI economy is not becoming a monopoly ; it is becoming a small, tightly connected club." },
      { p: "That club is now a geopolitical actor. In two weeks, a chip CEO resigned and came back with the help of the White House [@nvidiareinstate, @nbcpressure], Anthropic and OpenAI lined up behind export-control bills [@openaichips, @semafor], Washington moved to close the remote-access loophole [@remoteaccessrule], and a researcher showed that export-controlled Blackwell GPUs still trained China's leading open models [@depue2026]. Chips have become the main lever of the US vs China rivalry, and the people who make, sell and use them sit at the same table as the two presidents, sometimes literally (Figure 3)." },
      { p: "For practitioners, the lesson is simpler. Whether the next frontier model comes from San Francisco or Hangzhou, open or closed, it will be shaped as much by export rules, chip supply and capital markets as by research." },
    ],
    references: {
      nvidiaceo: { author: "NVIDIA", title: "NVIDIA Announces CEO Transition", date: "Nov 12, 2026", url: "https://nvidianews.nvidia.com/news/nvidia-announces-ceo-transition" },
      huanginvestigation: { author: "Let's Data Science", title: "Jensen Huang Ran Nvidia for 33 Years. He Was Gone Before the Opening Bell", date: "Nov 12, 2026", url: "https://letsdatascience.com/blog/jensen-huang-ran-nvidia-33-years-gone-before-opening-bell" },
      huangtestify: { author: "Al Jazeera", title: "Jensen Huang agrees to testify before US House, says can resume CEO role", date: "Nov 17, 2026", url: "https://www.aljazeera.com/economy/2026/11/17/jensen-huang-to-testify-before-us-house-committees-next-month" },
      boardnoreturn: { author: "NPR", title: "Nvidia board says it does not intend to reinstate Jensen Huang as CEO", date: "Nov 17, 2026", url: "https://www.kuow.org/npr-news/2026-11-17/nvidia-board-says-it-does-not-intend-to-reinstate-jensen-huang-as-ceo" },
      nbcpressure: { author: "NBC Bay Area", title: "Nvidia chairman says board does not intend to reinstate Jensen Huang as CEO", date: "Nov 17, 2026", url: "https://www.nbcbayarea.com/news/national-international/jensen-huang-questioning-congress/4177310/" },
      nvidiareinstate: { author: "NVIDIA", title: "NVIDIA Board Reinstates Jensen Huang as President, CEO and Board Director", date: "Nov 23, 2026", url: "https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000090/nov23pressrelease.htm" },
      nvidiaipo: { author: "Bloomberg Government", title: "Nvidia Mulls $10 Billion Anthropic IPO Backing, Reuters Says", date: "Sep 11, 2026", url: "https://news.bgov.com/capital-markets/nvidia-in-talks-to-invest-up-to-10b-in-anthropic-ipo-reuters" },
      stocktwitsnvidia: { author: "Stocktwits", title: "Anthropic Officially Prices Its IPO At $83 A Share In $81.3B Debut, Shattering IPO Records", date: "Nov 18, 2026", url: "https://stocktwits.com/news-articles/markets/equity/anthropic-officially-prices-its-ipo-at-83-a-share-in-81-3-b-debut-shattering-ipo-records/cNbLpmoR9iI" },
      tnwipo: { author: "The Next Web", title: "Anthropic prices its IPO at $83 a share, valuing it at about $1.5tn", date: "Nov 18, 2026", url: "https://thenextweb.com/news/anthropic-ipo-prices-83-share-1-5-trillion-record-raise" },
      reutersipo: { author: "Reuters", title: "Anthropic raises record $81 billion in IPO at $1.5 trillion valuation", date: "Nov 19, 2026", url: "https://www.emirates247.com/business/anthropic-raises-record-81-billion-in-ipo-at-15-trillion-valuation/7948" },
      nprdebut: { author: "NPR", title: "Investors scramble for a piece of AI giant Anthropic in blockbuster IPO", date: "Nov 19, 2026", url: "https://www.stlpr.org/npr/2026-11-19/investors-scramble-for-a-piece-of-ai-giant-anthropic-in-blockbuster-ipo" },
      reutersclose: { author: "Reuters", title: "Anthropic's blockbuster debut tests Wall Street's faith in AI boom", date: "Nov 19, 2026", url: "https://www.devdiscourse.com/article/international/4009769-anthropics-blockbuster-debut-tests-wall-streets-faith-in-ai-boom" },
      stockanalysisant: { author: "Stock Analysis", title: "Anthropic opens 34% above IPO price", date: "Nov 19, 2026", url: "https://stockanalysis.com/news/anthropic-opens-34-percent-above-ipo-price/" },
      forbescofounders: { author: "Forbes", title: "Anthropic's IPO adds $73 billion to the fortunes of its cofounders and early investors", date: "Nov 19, 2026", url: "https://www.forbes.com.au/?p=215766" },
      officechai: { author: "OfficeChai", title: "Anthropic's IPO Could Make More Than Half Its 5,300 Employees Millionaires", date: "Nov 19, 2026", url: "https://officechai.com/ai/anthropics-ipo-could-make-more-than-half-its-5300-employees-millionaires-with-600-holding-stakes-worth-over-100-million/" },
      s1compute: { author: "Business Today", title: "Anthropic prices IPO at US$83 a share, above range, in blockbuster listing", date: "Nov 19, 2026", url: "https://www.businesstoday.com.my/2026/11/19/anthropic-prices-ipo-at-us83-a-share-above-range-in-blockbuster-listing/" },
      applefy: { author: "Apple", title: "Apple reports fourth quarter results", date: "Nov 2, 2026", url: "https://last10k.com/sec-filings/aapl/0000320193-26-000024.htm" },
      alphabetq3: { author: "Alphabet", title: "Alphabet Announces Third Quarter 2026 Results", date: "Oct 28, 2026", url: "https://www.sec.gov/Archives/edgar/data/0001652044/000165204426000080/googexhibit991q32026.htm" },
      msftfy: { author: "Microsoft", title: "2026 Annual Report", date: "2026", url: "https://www.microsoft.com/investor/reports/ar26/" },
      circulardeals: { author: "Bloomberg", title: "Nvidia Is at the Center of Circular AI Deals", date: "Oct 26, 2026", note: "Chart" },
      amddeal: { author: "Reuters", title: "AMD to sell Anthropic tens of billions in AI servers, invest up to $5 billion in startup", date: "Jul 22, 2026", url: "https://arynews.tv/amd-enters-major-deal-with-anthropic" },
      openaichips: { author: "Bloomberg", title: "OpenAI Joins Groundswell of Support for AI Chip Control Measures", date: "Nov 12, 2026", url: "https://www.bloomberg.com/news/articles/2026-11-12/openai-joins-groundswell-of-support-for-ai-chip-control-measures" },
      semafor: { author: "WinBuzzer", title: "OpenAI Reportedly Backs Tighter AI Chip Controls on China", date: "Nov 13, 2026", url: "https://winbuzzer.com/2026/11/13/ai-developer-openai-reportedly-backs-tighter-ai-chip-controls-on-china-xcxwbn/" },
      anthropiciti: { author: "AI Weekly", title: "Anthropic Quits ITI After Push to Strip Chip Export Bills", url: "https://aiweekly.co/alerts/anthropic-quits-iti-after-push-to-strip-chip-export-bills" },
      depue2026: { author: "Will DePue, Unemployment Labs", title: "Top Chinese Frontier AI Models Carry the Fingerprint of Export-Controlled NVIDIA Blackwell GPUs", date: "Nov 12, 2026", url: "https://unemploymentlabs.com/checkpoint-forensics" },
      remoteaccessrule: { author: "Mobile World Live", title: "US moves to close loophole on China's remote access to AI chips", date: "Nov 16, 2026", url: "https://www.mobileworldlive.com/?p=518170" },
      huangbeijing: { author: "Reuters", title: "US clears H200 chip sales to 10 China firms as Nvidia CEO looks for breakthrough", date: "May 14, 2026", url: "https://www.nst.com.my/amp/business/corporate/2026/05/1439676/us-clears-h200-chip-sales-10-china-firms-nvidia-ceo-looks" },
      statedinner: { author: "Al Jazeera", title: "Trump praises US-China friendship at state dinner with Xi Jinping", date: "Sep 25, 2026", url: "https://www.aljazeera.com/news/2026/9/25/trump-praises-us-china-friendship-at-state-dinner-with-xi-jinping" },
      fastcompany: { author: "Fast Company", title: "Jensen Huang's resignation from Nvidia won't end his problems with Congress", date: "Nov 13, 2026", url: "https://fastcompany.com/91642370/jensen-huangs-resignation-from-nvidia-wont-end-his-problems-with-congress" },
      siliconuk: { author: "Silicon UK", title: "Congress promises closer look at Nvidia after Huang resignation", date: "Nov 13, 2026", url: "https://www.silicon.co.uk/cloud/ai/congress-nvidia-632313" },
      scotthearing: { author: "Decrypt", title: "Congress Summons Ex-Nvidia CEO Jensen Huang, Lutnick Over Chip Exports to China", date: "Nov 13, 2026", url: "https://decrypt.co/383211/congress-summons-ex-nvidia-ceo-jensen-huang-lutnick-over-chip-exports-to-china" },
      congressconsensus: { author: "Latin Times", title: "Jensen Huang resigns as China chip export controls tighten", date: "Nov 13, 2026", url: "https://www.latintimes.com/jensen-huang-resigns-china-chip-export-controls-601367" },
    },
  },

  "open-source-ai": {
    subtitle: "From small models to high-end cloud computed frontier models",
    byline: "Pierre Prudhomme · Applied AI Engineer, Ontraak",
    date: "July 2026",
    blocks: [
      { h: "Current context for open-source AI with Kimi K3" },
      { p: "The 16th of July, MoonshotAI a Chinese research lab released their new model Kimi 3 after previously released Kimi 2.6 and Kimi 2.7 both already frontier adjacent level model. K3 is the first open-weight model to land inside the frontier cluster: third on the Artificial Analysis Intelligence Index, behind only GPT-5.6 Sol Max and Claude Fable 5, and first in the Frontend Code Arena [@r1]. Built for agentic and long-running task as expected from a top contender. But the decisive difference is distribution : their weights are completely free and published online on HuggingFace with 2.8T parameters beating Deepseek v4 as the open-weight biggest model [@r2]. Weights and technical report landed on the 27 July putting a Chinese lab on top of the open-weight field [@r3]." },
      { p: "So what does it takes to run locally frontier-level intelligence. The model has 2.8T parameters but only activates 104B on each inference run due to their mixture of experts architecture (using 16 out of 896 experts) and support 1M context window. All this build on their newly discovered attention architecture Kimi Delta Attention [@r3, @r4]. Currently shipped under a modified MIT license without original training data and code : open-weight not open-source. The download alone is close to 1.4TB in terms of size and self-hosting it will need colossal cluster infrastructure, about 2TB of VRAM [@r5]. The most capable open-weight model in existence is therefore downloadable by anyone and operable by almost no one. The practical floor is not an enthusiast with a workstation; it is a funded organisation with an AI oriented data center." },
      { p: "On the 24th of July, Jensen Huang made his first X post to circulate a three-page letter **\"Open Weights and American AI Leadership\"** [@r6], fifty companies signed within two days such as Mistral, Ollama, IBM and AMD [@r7]. None of the arguments in it are new:" },
      { list: ["access,", "cost-matching,", "no vendor lock-in,", "more eyes on the flaws."] },
      { p: "What's new is the audience. The case for openness stopped being a preference among practitioners and became a filing addressed to lawmakers, four days after reports that Washington was reviving a push to ban Chinese models and eight days after the new API debut of the leading open-source model who reached frontier level [@r8]. The letter was written during the API debut but landed three days before the weights went public. The original twenty-five signatories on day one included no company selling access to a closed frontier model. OpenAI and Google signed only after the omission was noticed; Amazon still not signed yet, and Anthropic just answered separately on it with a related communication by the CEO Dario Amodei. Everyone here is talking their book, NVIDIA sells the accelerators, the frontier labs need to be rare. Neither fact makes either case wrong. With Kimi K3 benchmarking near the proprietary systems, the question is no longer whether an open model can do the job. It's whether you'll still be allowed to download it." },
      { p: "Anthropic finally published their answer to this issue, and it is narrower than the framing it received. On the 27th of July, Amodei [@r9] states plainly that Anthropic has never advocated a ban on open-weight models, and calls open models without dangerous capabilities a public good. He agrees with much of the letter thesis on access, competition and customer control. What he rejects is one claim in particular: that open weights necessarily make AI safer, or hand defenders an advantage over attackers [@r10]." },
      { p: "They highlight other choke-points such as keeping advanced chips out of authoritarian hands, stopping industrial-scale distillation (training on the outputs of a competitor's model), and mandatory safety testing for every sufficiently capable model, open or closed [@r11]. The last is the one worth sitting with, because it does not sort models by licence at all, whereas in the letter every model release is treated the same, Amodei sorts model by capability." },
    ],
    references: {
      r1: { author: "Nathan Lambert, Interconnects", title: "Kimi K3: The Open-Weights Escalation", date: "Jul 2026", url: "https://www.interconnects.ai/p/kimi-k3-the-open-weights-escalation" },
      r2: { author: "Simon Willison", title: "DeepSeek V4—Almost on the Frontier, a Fraction of the Price", date: "Apr 24, 2026", url: "https://simonwillison.net/2026/apr/24/deepseek-v4/" },
      r3: { author: "Moonshot AI", title: "Kimi K3", date: "Jul 16, 2026", url: "https://www.kimi.com/blog/kimi-k3" },
      r4: { author: "Tom's Hardware", title: "Moonshot AI Releases Weights for Kimi K3, Firing a Shot Across the Bow of OpenAI and Anthropic", date: "Jul 28, 2026", url: "https://www.tomshardware.com/tech-industry/artificial-intelligence/moonshot-ai-releases-weights-for-kimi-k3-firing-a-shot-across-the-bow-of-openai-and-anthropic-open-weight-model-performs-almost-as-well-as-frontier-models-while-being-2-3x-easier-to-run" },
      r5: { author: "Tech Startups", title: "Moonshot AI Releases Kimi K3 Open Weights, Largest Free AI Model Ever at 2.8 Trillion Parameters", date: "Jul 27, 2026", url: "https://techstartups.com/2026/07/27/moonshot-ai-releases-kimi-k3-open-weights-largest-free-ai-model-ever-at-2-8-trillion-parameters/" },
      r6: { author: "Jensen Huang, NVIDIA", title: "Open Weights and American AI Leadership", date: "Jul 24, 2026", url: "https://www.microsoft.com/en-us/corporate-responsibility/topics/open-weight/" },
      r7: { author: "Sandy Carter, Forbes", title: "Huang's Open Weights Letter Doubled to 50 Without Amazon and Anthropic", date: "Jul 25, 2026", url: "https://www.forbes.com/sites/sandycarter/2026/07/25/huangs-open-weights-letter-doubled-to-50-without-amazon-and-anthropic/" },
      r8: { author: "Tom's Hardware", title: "Nvidia and 24 Other Companies Sign Open-Weights Letter as Washington Weighs Chinese AI Model Ban", date: "Jul 24, 2026", url: "https://www.tomshardware.com/tech-industry/artificial-intelligence/nvidia-and-24-other-companies-sign-open-weights-letter-as-washington-weighs-chinese-ai-model-ban" },
      r9: { author: "Dario Amodei, Anthropic", title: "Our Position on Open-Weights Models", date: "Jul 27, 2026", url: "https://www.anthropic.com/news/position-open-weights-models" },
      r10: { author: "Madison Mills, Axios", title: "Anthropic CEO Dario Amodei Says He Does Not Support Open-Weight AI Ban", date: "Jul 27, 2026", url: "https://www.axios.com/2026/07/27/anthropic-open-weight-ban-china-dario-amodei" },
      r11: { author: "CNBC", title: "Anthropic CEO Dario Amodei Says AI Company Isn't Advocating for Ban of Open-Weight Models", date: "Jul 27, 2026", url: "https://www.cnbc.com/2026/07/27/anthropic-ceo-dario-amodei-isnt-advocating-open-weight-model-ban.html" },
    },
  },
}
