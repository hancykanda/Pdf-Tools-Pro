// Exam/year listing following the layout of maktaba.tetea.org/results.
// Years mirrored locally link to /exam-results/...; other years link to the source archive.
export type ResultRow = { year: string; label: string; href: string; local: boolean; external: boolean };
export type ResultSection = { anchor: string; heading: string; rows: ResultRow[] };

export const RESULT_SECTIONS: ResultSection[] = [
  {
    "anchor": "SFNA",
    "heading": "SFNA Standard 4 Exam Results",
    "rows": [
      {
        "year": "2025",
        "label": "2025 Results",
        "href": "/exam-results/SFNA2025/sfna.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/SFNA2023/sfna.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2022/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2021/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2020/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2019/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2018/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2017/sfna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2016/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "2015 Results",
        "href": "https://maktaba.tetea.org/exam-results/SFNA2015/index.htm",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "PSLE",
    "heading": "PSLE Standard 7 Exam Results",
    "rows": [
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/PSLE2023/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2022/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2021/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2020/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2019/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2018/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2017/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2016/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "2015 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2015/psle.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "2014 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2014/psle2014.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2013",
        "label": "2013 Results",
        "href": "https://maktaba.tetea.org/exam-results/PSLE2013/psle.htm",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "FTNA",
    "heading": "FTNA Form 2 Exam Results",
    "rows": [
      {
        "year": "2025",
        "label": "2025 Results",
        "href": "/exam-results/FTNA2025/ftna.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/FTNA2023/ftna.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2022/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2021/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2020/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2019/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2018/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2017/ftna.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2016/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "2015 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTNA2015/formtwo-2015.html",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "2014 Results (Updated)",
        "href": "https://maktaba.tetea.org/exam-results/FTSEE2014-2/formtwo-2014-2.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "2014 Results",
        "href": "https://maktaba.tetea.org/exam-results/FTSEE2014/formtwo-2014.html",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "QT",
    "heading": "QT Qualifying Test Results",
    "rows": [
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/QT2023/qt2023.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2022/qt2022.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2021/qt2021.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2020/qt2020.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2019/qt2019.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2018/qt2018.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2017/qt2017.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/QT2016/QT2016.html",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "CSEE",
    "heading": "CSEE Form 4 Exam Results",
    "rows": [
      {
        "year": "2023",
        "label": "Exam Results",
        "href": "/exam-results/CSEE2023/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2022/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2021/csee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2020/csee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2019/csee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2018/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2017/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2016/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2015/Olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2014/olevel2014.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2013",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2013/olevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2012",
        "label": "Exam Results (Re-scored)",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2012-2/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "",
        "label": "Exam Results (Original)",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2012/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2011",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2011/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2010",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2010/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2009",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2009/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2008",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2008/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2007",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2007/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2006",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2006/olevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2005",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2005/OLEVEL.html",
        "local": false,
        "external": true
      },
      {
        "year": "2004",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2004/olevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2003",
        "label": "Exam Results",
        "href": "https://maktaba.tetea.org/exam-results/CSEE2003/olevel.html",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "ACSEE",
    "heading": "ACSEE Form 6 Exam Results",
    "rows": [
      {
        "year": "2024",
        "label": "2024 Results",
        "href": "/exam-results/ACSEE2024/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/ACSEE2023/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2022/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2021/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2020/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2019/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2018/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2017/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2016/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "2015 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2015/alevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "2014 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2014/alevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2013",
        "label": "2013 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2013/alevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2012",
        "label": "2012 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2012/alevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2011",
        "label": "2011 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2011/alevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2010",
        "label": "2010 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2010/alevel.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2009",
        "label": "2009 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2009/alevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2007",
        "label": "2007 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2007/alevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2006",
        "label": "2006 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2006/alevel.html",
        "local": false,
        "external": true
      },
      {
        "year": "2005",
        "label": "2005 Results",
        "href": "https://maktaba.tetea.org/exam-results/ACSEE2005/alevel.html",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "DSEE",
    "heading": "DSEE Diploma in Secondary Education Exam Results",
    "rows": [
      {
        "year": "2024",
        "label": "2024 Results",
        "href": "/exam-results/DSEE2024/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2023",
        "label": "2023 Results",
        "href": "/exam-results/DSEE2023/index.htm",
        "local": true,
        "external": false
      },
      {
        "year": "2022",
        "label": "2022 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2022/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2021",
        "label": "2021 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2021/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2020/index.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2019/dsee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2018",
        "label": "2018 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2018/dsee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2017",
        "label": "2017 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2017/dsee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2016",
        "label": "2016 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2016/dsee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2015",
        "label": "2015 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2015/dsee.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2014",
        "label": "2014 Results",
        "href": "https://maktaba.tetea.org/exam-results/DSEE2014/dsee.htm",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "DTE",
    "heading": "DTE Diploma in Technical Education Results",
    "rows": [
      {
        "year": "2019",
        "label": "2019 Results",
        "href": "https://maktaba.tetea.org/exam-results/DTE/2019/dte.htm",
        "local": false,
        "external": true
      },
      {
        "year": "2020",
        "label": "2020 Results",
        "href": "https://maktaba.tetea.org/exam-results/DTE/2020/index.htm",
        "local": false,
        "external": true
      }
    ]
  },
  {
    "anchor": "HESLB",
    "heading": "HESLB Loan Results",
    "rows": [
      {
        "year": "2012",
        "label": "2012-2013 Loan Allocations",
        "href": "https://maktaba.tetea.org/exam-results/HESLB2012/loans.htm",
        "local": false,
        "external": true
      }
    ]
  }
];
