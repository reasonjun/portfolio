import { describe, expect, it } from "vitest";
import { EXPERIENCES_DATA } from "@/data/experiences";
import { PROFILE } from "@/data/profile";
import { HOME_PROJECT_IDS, PDF_CHUNK_IDS } from "@/data/project-lists";
import { PROJECTS_DATA } from "@/data/projects";
import {
  getArchiveRows,
  getCaseStudies,
  getCaseStudyById,
  getHomeProjects,
  getPdfChunks,
} from "./projects";

describe("프로젝트 데이터", () => {
  it("사례가 있는 프로젝트 9개가 데이터 순서대로 있다", () => {
    expect(getCaseStudies().map((project) => project.id)).toEqual([
      "enterprise-legal-management",
      "external-settlement-system",
      "ip-management-system",
      "ats-monitoring-system",
      "design-system",
      "wysiwyg-editor",
      "tactile-graphics-editor",
      "water-sewage-management",
      "web-based-mes",
    ]);
  });

  it("홈 목록은 사례가 있는 프로젝트만 중복 없이 가리킨다", () => {
    expect(() => getHomeProjects()).not.toThrow();
    expect(new Set(HOME_PROJECT_IDS).size, HOME_PROJECT_IDS.join(", ")).toBe(
      HOME_PROJECT_IDS.length,
    );
  });

  it("PDF 목록의 덩어리는 모두 실을 수 있다", () => {
    expect(() => getPdfChunks()).not.toThrow();
    expect(getPdfChunks().map(({ chunk }) => chunk.id)).toEqual(PDF_CHUNK_IDS);
  });

  it("아카이브는 전체 프로젝트 16개를 담는다", () => {
    expect(getArchiveRows()).toHaveLength(16);
  });

  const water = getCaseStudyById("water-sewage-management");

  it("상·하수도 프로젝트는 정해 둔 이름·기간·팀을 쓴다", () => {
    expect(water).toMatchObject({
      title: "상·하수도 운영관리 시스템",
      period: "2019. 02.~2022. 07.",
      company: "(주)이노데일",
      caseStudy: { team: "프론트엔드·백엔드 6" },
    });
  });

  it("상·하수도 프로젝트의 사례 순서", () => {
    expect(water?.caseStudy.chunks.map((chunk) => chunk.id)).toEqual([
      "leakage-analysis-history",
      "outage-pipe-trace",
      "finance-forecast-sql",
      "diagram-table-restore",
    ]);
  });

  it("상·하수도 사례 글에 도메인 오용 표현과 원본 코드와 다른 주장이 없다", () => {
    const text = JSON.stringify(water);
    expect(text).not.toMatch(/관망 해석|수리해석|국제 표준을 구현|누수 탐지/);
    // 재정수지: 분석 건 번호가 NULL로 고정돼 수정값·지정 물가상승률이 계산에 쓰이지 않고, 재계산은 고친 값을 지운다.
    expect(text).not.toMatch(
      /덮어써지지 않습니다|계산값보다 앞세|분석 건에 지정한 값/,
    );
    // 누수량: 0.02를 곱하는 입력은 관로연장이 아니라 상수관 개수 컬럼이다.
    expect(text).not.toContain("0.02 × 관로연장");
  });

  it("아카이브 부제는 45자 이하다", () => {
    const tooLong = PROJECTS_DATA.filter(
      (project) => [...project.description].length > 45,
    ).map((project) => project.id);
    expect(tooLong).toEqual([]);
  });

  it("프로젝트 id가 중복되지 않는다", () => {
    const ids = PROJECTS_DATA.map((project) => project.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    [
      "enterprise-legal-management",
      [
        "fsd-boundary-check",
        "blue-green-deploy",
        "bff-auth-flow",
        "msw-mock-switch",
      ],
    ],
    ["water-sewage-management", ["diagram-table-restore"]],
  ])("%s 프로젝트의 그림이 연결된 덩어리", (id, expected) => {
    const figureIds = getCaseStudyById(id)?.caseStudy.chunks.flatMap((chunk) =>
      chunk.figure ? [chunk.id] : [],
    );
    expect(figureIds).toEqual(expected);
  });

  it("공개 저장소의 프로젝트·경력 글에 주소·IP·키·비공개 자료 언급이 없다", () => {
    expect(JSON.stringify([PROJECTS_DATA, EXPERIENCES_DATA])).not.toMatch(
      /https?:\/\/|\b\d{1,3}(\.\d{1,3}){3}\b|appkey|api[_-]?key|career|감리|이력서/i,
    );
  });

  it("모든 프로젝트와 경력에서 '채용관리솔루션' 표기를 쓴다", () => {
    const text = JSON.stringify([PROJECTS_DATA, EXPERIENCES_DATA]);
    expect(text).not.toContain("채용 관리 솔루션");
  });
});

describe("경력 데이터", () => {
  it("모든 경력에 직무, 한 줄 소개, 한 일 목록이 있다", () => {
    const incomplete = EXPERIENCES_DATA.filter(
      (experience) =>
        experience.jobs.length === 0 ||
        !experience.tagline.trim() ||
        experience.duties.length === 0,
    ).map((experience) => experience.id);
    expect(incomplete).toEqual([]);
  });

  it("직무는 표준 직무명만 쓴다", () => {
    const jobs = new Set(
      EXPERIENCES_DATA.flatMap((experience) => experience.jobs),
    );
    expect([...jobs].sort()).toEqual(["QA", "백엔드 개발", "프론트엔드 개발"]);
  });

  it("경력·프로젝트·프로필 문구는 '프론트엔드'·'프론트엔드·백엔드'로 표기한다", () => {
    const text = JSON.stringify([EXPERIENCES_DATA, PROJECTS_DATA, PROFILE]);
    expect(text).not.toContain("프런트엔드");
    expect(text).not.toContain("풀스택");
  });

  it("닷 경력에 초기 로딩 1분 이상 → 1초로 단축한 문장이 있다", () => {
    const dot = EXPERIENCES_DATA.find((experience) => experience.id === "dot");
    expect(
      dot?.duties.some((duty) => duty.includes("1분 이상 → 1초로 단축")),
    ).toBe(true);
  });

  it("닷은 백엔드 개발 직무를 뒷받침하는 Java/Spring Boot 문장이 있다", () => {
    const dot = EXPERIENCES_DATA.find((experience) => experience.id === "dot");
    expect(dot?.jobs).toContain("백엔드 개발");
    expect(dot?.duties.some((duty) => duty.includes("Java/Spring Boot"))).toBe(
      true,
    );
  });
});
