package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class SupportRespondRequest {
    private Long employeeId;
    private String response;
    private String status;

    public SupportRespondRequest() {
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Long employeeId) {
        this.employeeId = employeeId;
    }

    public String getResponse() {
        return response;
    }

    public void setResponse(String response) {
        this.response = response;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
