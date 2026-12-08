# 맛로그 ERD (1주 차, P0)

API 명세([openapi.yaml](openapi.yaml))의 데이터를 어떤 테이블에 저장할지 정한 문서다. DB는 PostgreSQL을 쓴다.

## 1. 한눈에 보기

| 모듈 | 테이블 | 저장하는 것 |
|---|---|---|
| 회원 | `user`, `session`, `account`, `verification` | 회원, 로그인 상태, 비밀번호 (Better Auth 기본 테이블) |
| 맛집 | `restaurants` | 맛집 정보와 정렬용 집계 |
| 예약 | `time_slots`, `reservations` | 예약 시간대와 손님의 예약 |
| 리뷰 | `reviews`, `review_photos`, `hashtags`, `review_hashtags` | 리뷰, 사진, 해시태그 |

실선은 외래 키가 있는 관계, 점선은 ID만 저장하는 관계다.

```mermaid
erDiagram
    user ||--o{ session : "로그인"
    user ||--o{ account : "인증 수단"
    user ||..o{ restaurants : "등록"
    user ||..o{ reservations : "예약"
    user ||..o{ reviews : "작성"
    restaurants ||..o{ time_slots : "시간대"
    restaurants ||..o{ reviews : "리뷰"
    time_slots ||--o{ reservations : "예약"
    reservations |o..o| reviews : "방문 확인"
    reviews ||--o{ review_photos : "사진"
    reviews ||--o{ review_hashtags : "태그 연결"
    hashtags ||--o{ review_hashtags : "태그 연결"

    user {
        text id PK
        text email UK
        text name
        text role
    }
    session {
        text id PK
        text user_id FK
        text token UK
        timestamp expires_at
    }
    account {
        text id PK
        text user_id FK
        text provider_id
        text password
    }
    verification {
        text id PK
        text identifier
        text value
        timestamp expires_at
    }
    restaurants {
        uuid id PK
        text owner_id
        varchar name
        varchar address
        integer rating_sum
        integer review_count
        integer reservation_count
    }
    time_slots {
        uuid id PK
        uuid restaurant_id
        timestamptz start_at
        integer capacity
        integer reserved_count
    }
    reservations {
        uuid id PK
        uuid time_slot_id FK
        text customer_id
        integer party_size
        text status
    }
    reviews {
        uuid id PK
        uuid restaurant_id
        text author_id
        uuid reservation_id UK
        date visited_on
        integer rating
    }
    review_photos {
        uuid review_id PK, FK
        integer position PK
        text photo_key UK
    }
    hashtags {
        uuid id PK
        varchar name UK
    }
    review_hashtags {
        uuid review_id PK, FK
        uuid hashtag_id PK, FK
        integer position
    }
```

## 2. 공통 규칙

- 이름은 DB에서 `snake_case`, API에서 `camelCase`를 쓴다.
- 우리가 만드는 테이블의 ID는 `uuid`다. 회원 ID만 Better Auth에 맞춰 `text`다.
- 우리가 만드는 테이블의 시각은 `timestamptz(3)`이다. 시간대까지 고려해 저장하고, 자바스크립트 `Date`처럼 밀리초까지만 저장해 커서 비교가 어긋나지 않게 한다.
- 표에 "NULL 가능"이라고 적지 않은 컬럼은 모두 `NOT NULL`이다.

## 3. 테이블

### 회원 모듈

Better Auth가 정한 구조를 따르고 `role`만 추가한다. 실제 타입은 Better Auth가 생성하는 스키마를 기준으로 한다.

**user**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | 회원 ID |
| `name` | text | API의 `nickname` |
| `email` | text, UNIQUE | 로그인 이메일 |
| `email_verified` | boolean | 1주 차에는 쓰지 않음 |
| `image` | text, NULL 가능 | 1주 차에는 쓰지 않음 |
| `role` | text | `CUSTOMER`, `OWNER`, `ADMIN` (추가한 컬럼) |
| `created_at`, `updated_at` | timestamp | 가입·수정 시각 |

**session**: 로그인할 때마다 한 줄씩 생기고, 로그아웃하면 지워진다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | 세션 ID |
| `user_id` | text, FK → `user.id` | 로그인한 회원 |
| `token` | text, UNIQUE | 쿠키와 대조하는 값 |
| `expires_at` | timestamp | 만료 시각 |
| `ip_address`, `user_agent` | text, NULL 가능 | 접속 환경 |
| `created_at`, `updated_at` | timestamp | 생성·수정 시각 |

**account**: 로그인 수단을 저장한다. 비밀번호 해시는 `user`가 아니라 여기에 있다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | 계정 ID |
| `user_id` | text, FK → `user.id` | 회원 |
| `provider_id`, `account_id` | text | 로그인 방식과 그 방식에서의 ID |
| `password` | text, NULL 가능 | 비밀번호 해시 (이메일 가입만) |
| `access_token`, `refresh_token`, `id_token`, `scope` | text, NULL 가능 | P1 소셜 로그인용 |
| `access_token_expires_at`, `refresh_token_expires_at` | timestamp, NULL 가능 | P1 소셜 로그인용 |
| `created_at`, `updated_at` | timestamp | 생성·수정 시각 |

**verification**: 이메일 인증용 테이블이다. 1주 차에는 쓰지 않지만 Better Auth 기본 구성이라 함께 만든다. 컬럼은 `id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at`이다.

### 맛집 모듈

**restaurants**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid, PK | 맛집 ID |
| `owner_id` | text | 등록한 회원 ID |
| `name` | varchar(50) | 이름 |
| `category` | text | `FINE_DINING`, `OMAKASE`, `LOCAL` |
| `region` | text | 17개 시·도 코드 |
| `address` | varchar(200) | 주소 |
| `rating_sum` | integer, 기본 0 | 별점 합계 |
| `review_count` | integer, 기본 0 | 리뷰 수 |
| `average_rating` | numeric, NULL 가능 | `rating_sum / review_count`를 DB가 자동 계산. 리뷰가 없으면 NULL |
| `reservation_count` | integer, 기본 0 | 취소되지 않은 누적 예약 건수 (인기순) |
| `created_at` | timestamptz(3) | 등록 시각 |

- UNIQUE `(name, address)` → 409 `RESTAURANT_ALREADY_EXISTS`
- 인덱스 `(created_at, id)`: 기본 정렬인 최근 등록순
- 인덱스 `(owner_id, created_at, id)`: 내가 등록한 맛집 목록

### 예약 모듈

**time_slots**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid, PK | 시간대 ID |
| `restaurant_id` | uuid | 맛집 ID |
| `start_at` | timestamptz(3) | 시작 시각 |
| `capacity` | integer | 총 인원 |
| `reserved_count` | integer, 기본 0 | 예약된 인원 |
| `created_at` | timestamptz(3) | 등록 시각 |

- UNIQUE `(restaurant_id, start_at)` → 409 `TIME_SLOT_ALREADY_EXISTS`. 날짜별 조회에도 쓰인다.
- CHECK `0 <= reserved_count AND reserved_count <= capacity`: 코드에 실수가 있어도 정원을 넘지 못한다.

**reservations**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid, PK | 예약 ID |
| `time_slot_id` | uuid, FK → `time_slots.id` | 시간대 |
| `customer_id` | text | 예약한 회원 ID |
| `party_size` | integer | 예약 인원. CHECK 1~20 |
| `status` | text | `CONFIRMED`, `CANCELLED` |
| `created_at` | timestamptz(3) | 예약 시각 |
| `cancelled_at` | timestamptz(3), NULL 가능 | 취소 시각 |

- 부분 UNIQUE `(time_slot_id, customer_id) WHERE status = 'CONFIRMED'` → 409 `RESERVATION_ALREADY_EXISTS`. 취소한 예약은 제외하므로 다시 예약할 수 있다.
- 인덱스 `(customer_id, created_at, id)`: 내 예약 목록
- 인덱스 `(time_slot_id)`: 매장의 날짜별 예약 목록

### 리뷰 모듈

**reviews**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid, PK | 리뷰 ID |
| `restaurant_id` | uuid | 맛집 ID |
| `author_id` | text | 작성자 회원 ID |
| `reservation_id` | uuid, UNIQUE, NULL 가능 | 연결된 예약 ID |
| `visited_on` | date, NULL 가능 | 방문 날짜 (한국 시간) |
| `rating` | integer | 별점. CHECK 1~5 |
| `content` | varchar(2000) | 내용 |
| `created_at`, `updated_at` | timestamptz(3) | 작성·수정 시각 |

- UNIQUE `(reservation_id)` → 409 `RESERVATION_ALREADY_REVIEWED`. PostgreSQL은 NULL끼리 중복으로 보지 않으므로, 예약 없는 리뷰는 여러 개 저장된다.
- 인덱스 `(restaurant_id, created_at, id)`: 맛집별 리뷰 목록

**review_photos**: 사진 파일은 R2에 있고 여기에는 이름만 저장한다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `review_id` | uuid, PK, FK → `reviews.id` | 리뷰. 리뷰를 지우면 함께 삭제 |
| `position` | integer, PK | 표시 순서 |
| `photo_key` | text, UNIQUE | R2의 파일 이름 |

**hashtags**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid, PK | 해시태그 ID |
| `name` | varchar(20), UNIQUE | `#`을 뺀 이름 |

**review_hashtags**

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `review_id` | uuid, PK, FK → `reviews.id` | 리뷰. 리뷰를 지우면 함께 삭제 |
| `hashtag_id` | uuid, PK, FK → `hashtags.id` | 해시태그 |
| `position` | integer | 표시 순서 |

## 4. 관계

| 관계 | 종류 | 뜻 |
|---|---|---|
| 회원 – 맛집 | 1:N | 한 회원이 여러 맛집을 등록한다 |
| 맛집 – 시간대 | 1:N | 한 맛집이 여러 시간대를 연다 |
| 시간대 – 예약 | 1:N | 한 시간대에 여러 예약이 들어온다 |
| 회원 – 예약 | 1:N | 한 손님이 여러 번 예약한다 |
| 맛집 – 리뷰 | 1:N | 한 맛집에 여러 리뷰가 달린다 |
| 회원 – 리뷰 | 1:N | 한 손님이 여러 리뷰를 쓴다 |
| 예약 – 리뷰 | 1:1 (선택) | 예약 하나에 리뷰는 최대 하나다 |
| 리뷰 – 사진 | 1:N | 한 리뷰에 사진이 최대 5장이다 |
| 리뷰 – 해시태그 | N:M | 리뷰에 태그가 여러 개, 태그에도 리뷰가 여러 개다 |

N:M 관계는 두 테이블만으로 표현할 수 없어 `review_hashtags`라는 연결 테이블을 둔다.

## 5. 이렇게 설계한 이유

### 외래 키는 같은 모듈 안에서만 건다

외래 키는 없는 데이터를 가리키지 못하게 DB가 막는 규칙이다. 모듈 사이에도 걸면 2주 차에 서비스별로 DB를 나눌 때 모두 끊어야 한다. 그래서 다른 모듈의 데이터는 ID만 저장하고, 존재 여부는 그 모듈의 함수를 불러 확인한다.

대가도 있다. 모듈 사이의 데이터가 맞는지는 DB 대신 코드가 책임져야 한다.

### 예약된 인원을 시간대에 저장한다

예약을 매번 더해서 남은 자리를 구하면, 확인과 저장 사이에 다른 예약이 끼어들 수 있다. `reserved_count`가 있으면 확인과 차감을 한 문장으로 처리할 수 있다.

```sql
-- 4명 예약. 바뀐 행이 없으면 자리가 부족한 것이다
UPDATE time_slots
SET reserved_count = reserved_count + 4
WHERE id = :timeSlotId AND reserved_count + 4 <= capacity;
```

예약 저장과 위 UPDATE는 한 트랜잭션으로 묶는다. 취소할 때는 상태가 `CONFIRMED`인 예약만 `CANCELLED`로 바꾸고, **실제로 한 행이 바뀌었을 때만** 자리를 돌려준다. 취소 버튼을 두 번 눌러도 자리가 두 번 늘지 않는다.

### 별점과 예약 수를 맛집에도 저장한다 (비정규화)

별점순으로 정렬할 때마다 모든 리뷰를 계산하면 느리고, 맛집 모듈이 리뷰 테이블을 직접 읽어야 해서 모듈 규칙도 어긴다. 그래서 집계를 `restaurants`에 저장하고, 리뷰나 예약이 바뀔 때 맛집 모듈의 함수로 갱신한다.

평균 대신 합계와 개수를 저장하므로 "합계 +5, 개수 +1"처럼 더하기만 하면 된다. 평균은 DB가 계산하고 API에서 소수 첫째 자리로 반올림한다.

1주 차에는 원본과 집계를 한 트랜잭션으로 함께 저장한다. 2주 차에 DB가 나뉘면 RabbitMQ 메시지로 갱신한다.

### 방문 날짜를 리뷰에 복사한다

리뷰를 읽을 때마다 예약 모듈에 물어보지 않기 위해서다. 이미 지난 방문 날짜는 바뀌지 않으므로 복사해도 어긋나지 않는다.

### 계산할 수 있는 값은 저장하지 않는다

취소 마감(`cancelDeadline`)은 `start_at`으로, 남은 자리(`remainingCount`)는 `capacity - reserved_count`로 구한다.

## 6. API 명세와 대조

| API 필드 | 저장 위치 | 결과 |
|---|---|---|
| `Me`, `UserProfile`의 `nickname` | `user.name` | 이름이 다르므로 변환 |
| `Me.role` | `user.role` | 일치 |
| `password` | `account.password` (해시) | 원문은 저장하지 않음 |
| `Restaurant`의 기본 정보 | `restaurants`의 같은 이름 컬럼 | 일치 |
| `averageRating`, `reviewCount` | `restaurants.average_rating`, `review_count` | 일치 |
| `sort=POPULAR` | `restaurants.reservation_count` | 일치 |
| `GET /users/me/restaurants` | `restaurants.owner_id` | 로그인한 회원 ID로 조회 |
| `TimeSlot.remainingCount` | `capacity - reserved_count` | 계산 |
| `cancelDeadline` | `time_slots.start_at` | 계산 |
| `Reservation.startAt` | `time_slots.start_at` | 같은 모듈에서 JOIN |
| `Reservation.restaurant` | `time_slots.restaurant_id` | 이름은 맛집 모듈에서 조회 |
| `RestaurantReservation.customer` | `reservations.customer_id` | 닉네임은 회원 모듈에서 조회 |
| `Review.restaurant`, `Review.author` | `reviews.restaurant_id`, `author_id` | 이름은 각 모듈에서 조회 |
| `Review.photos` | `review_photos.photo_key` | `url`은 공개 주소와 합쳐 생성 |
| `Review.hashtags` | `hashtags.name` | 연결 테이블로 JOIN |
| `Review.visitedOn` | `reviews.visited_on` | 일치 |
| `Upload` | 없음 | 저장하지 않음. 리뷰에 쓰인 `photoKey`만 저장 |
