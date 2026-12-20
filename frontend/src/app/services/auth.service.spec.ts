import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('starts unauthenticated when localStorage is empty', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
  });

  it('persists token and user on login', () => {
    service.login({ email: 'qa@freelancehub.local', password: 'Password123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      message: 'Login successful',
      data: {
        accessToken: 'jwt-test-token',
        refreshToken: 'refresh-test-token',
        user: {
          id: 'u1',
          email: 'qa@freelancehub.local',
          firstName: 'QA',
          lastName: 'User',
          role: 'FREELANCER',
        },
      },
    });

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.getToken()).toBe('jwt-test-token');
    expect(service.currentUser()?.email).toBe('qa@freelancehub.local');
  });

  it('clears session on logout', () => {
    localStorage.setItem('fh_access_token', 'tok');
    localStorage.setItem('fh_user', JSON.stringify({ id: '1', email: 'a@b.com', firstName: 'A', lastName: 'B', role: 'CLIENT' }));
    service.logout();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/logout`);
    req.flush({ success: true, message: 'Logged out', data: null });

    expect(service.isAuthenticated()).toBeFalse();
    expect(service.getToken()).toBeNull();
  });
});
